import type {
  AutoMovieBodySide,
  IAutoMovieHumanDesign,
  IAutoMovieHumanError,
} from "@automovie/interface";

import type { AutoMovieHumanParameters } from "../../generation/anatomy/AutoMovieHumanParameters";
import { HUMAN_DESIGN_SITES } from "./HUMAN_DESIGN_SITES";
import type { humanDesignDimensions } from "./humanDesignDimensions";
import { humanParameterError } from "./humanParameterError";

type Name = IAutoMovieHumanDesign.Name;
type ISite = IAutoMovieHumanDesign.ISite;
type ITarget = IAutoMovieHumanDesign.ITarget;
type IDimensions = ReturnType<typeof humanDesignDimensions>;

interface INode extends ISite {
  readonly neutral: number;
  rule?: { readonly target: ITarget; readonly path: string; readonly order: number };
  pin?: string;
  achieved?: number;
  requested?: number;
  conflict?: string;
}

const SIDES = ["left", "right"] as const;

/**
 * Evaluate each selected length once. A ratio consumes the achieved length
 * of its reference, including any pin. A cycle invalidates its dependants,
 * leaving unrelated requests intact. No iteration over the person's shape.
 */
export function humanDesignTargets(
  design: IAutoMovieHumanDesign,
  neutral: IDimensions,
  stature: number,
  fixed: boolean,
  findings: IAutoMovieHumanError[],
): { lengths: IDimensions; proportions: AutoMovieHumanParameters.IProportion[]; usesJawWidth: boolean } {
  const lengths = { left: { ...neutral.left }, right: { ...neutral.right } };
  const sites = new Map<string, INode>();
  function site(name: Name, side?: AutoMovieBodySide): INode {
    const key: string = side ? side + "." + name : name;
    let node = sites.get(key);
    if (!node) {
      node =
        { name, ...(side && { side }), neutral: neutral[side ?? "left"][name] };
      sites.set(key, node);
    }
    return node;
  }
  function each({ name, side }: ISite): INode[] {
    return side || !HUMAN_DESIGN_SITES[name]
      ? [site(name, side)]
      : SIDES.map((half) => site(name, half));
  }

  let order: number = 0;
  for (const group of ["base", "targets"] as const) {
    const rows = design[group] ?? [];
    for (const single of [false, true])
      rows.forEach((target, index): void => {
        if ((target.side !== undefined) !== single) return;
        for (const node of each(target))
          node.rule = { target, path: "$.design." + group + "." + index, order: order + index };
      });
    order += rows.length;
  }
  design.pins?.forEach((pin, i) => {
    for (const node of each(pin)) node.pin = "$.design.pins." + i;
  });

  // Dependent lengths share their parent's scale until independently stated.
  const stack: INode[] = [];
  function resolve(node: INode): number {
    if (node.achieved !== undefined) return node.achieved;
    const { name, side, rule, neutral: original } = node;
    if (fixed || node.pin) node.achieved = original;
    const cycle: number = stack.indexOf(node);
    if (cycle >= 0) {
      const paths: string = stack.slice(cycle).map((item) =>
        item.rule?.path ?? item.name).join(" → ");
      node.conflict = "Cyclic length references through " + paths + ".";
      return original;
    }
    stack.push(node);
    function read(other: INode): number {
      const length: number = resolve(other);
      if (other.conflict && !other.pin && !fixed)
        node.conflict = other.conflict;
      return length;
    }
    function reference(key: Name): number {
      if (!HUMAN_DESIGN_SITES[key]) return read(site(key));
      if (side) return read(site(key, side));
      return (read(site(key, "left")) + read(site(key, "right"))) / 2;
    }
    let result: number = original;
    if (rule) {
      const { target } = rule;
      result = "mm" in target ? target.mm : target.ratio * (
        target.reference === "stature" ? stature :
          target.reference === "neutral" ? original : reference(target.reference));
    } else if (!node.pin && !fixed) {
      const parent: Name | undefined = PARENT[name];
      if (parent)
        result =
          original * (reference(parent) /
          neutral[side ??
          "left"][parent]);
      else if (name === "trunkLength")
        result = original - (reference("headHeight") - neutral.left.headHeight)
          - (reference("inseam") -
            (neutral.left.inseam +
            neutral.right.inseam) / 2);
    }
    stack.pop();
    if (!(result > 0 && result < Infinity))
      node.conflict =
        "The resulting length is outside the positive finite range.";
    if (rule && !node.conflict) {
      node.requested = result;
      // Landmark closure uses squared distances. Reject an unrepresentable
      // chord here so an unrelated limb can still be constructed.
      if (!(result * result > 0 && result * result < Infinity))
        node.conflict =
          "The squared length is outside the range of the landmark construction.";
      else if (name === "headHeight" && result >= stature)
        node.conflict =
          "Menton must stand above the floor at the fixed stature.";
      else if (name === "trunkLength" && result >= stature)
        node.conflict =
          "Cervicale and the crotch must both fit below the crown.";
      else if (
        (name === "inseam" ||
        name === "midpatellaHeight") &&
        result >= stature
      )
        node.conflict = "The leg landmarks must fit below the crown.";
    }
    if (node.achieved === undefined)
      node.achieved = node.conflict ? original : result;
    if (node.achieved !== result && !node.conflict)
      node.conflict =
        "The neutral length is fixed by " + (node.pin ??
        "the measured skeleton") + ".";
    return node.achieved;
  }
  for (const name of Object.keys(HUMAN_DESIGN_SITES) as Name[])
    for (const node of each({ name })) {
      const value = resolve(node);
      if (node.side) lengths[node.side][name] = value;
      else {
        lengths.right[name] = value;
        lengths.left[name] = value;
      }
    }
  const proportions: AutoMovieHumanParameters.IProportion[] = [];
  let usesJawWidth: boolean = false;
  for (const node of [...sites.values()].filter((item) => item.rule)
    .sort((a, b) => a.rule!.order - b.rule!.order)) {
    const { name, side, rule, neutral: neutralMm, requested: requestedMm, achieved: achievedMm } = node;
    const path = rule!.path;
    // Only the winning rows constrain subsequent profile construction.
    const target: ITarget = rule!.target;
    if (
      name === "jawWidth" ||
      ("reference" in target &&
      target.reference === "jawWidth")
    )
      usesJawWidth = true;
    if (node.conflict)
      findings.push(humanParameterError("constraint", path,
        "a compatible " + (side ? side + " " : "") + name,
        node.conflict + " Achieved " + achievedMm + " mm.", requestedMm));
    proportions.push({
      name,
      ...(side && { side }),
      path,
      neutralMm,
      ...(requestedMm !== undefined && { requestedMm }),
      achievedMm: achievedMm!,
    });
  }
  return { lengths, proportions, usesJawWidth };
}

/** A reference to one of these lengths follows the same dependency as the drawing. */
const PARENT: Partial<Record<Name, Name>> = {
  faceHeight: "headHeight",
  faceWidth: "headHeight",
  jawWidth: "faceWidth",
  noseProjection: "headHeight",
  eyeOpening: "faceHeight",
  handBreadth: "handLength",
  footBreadth: "footLength",
};
