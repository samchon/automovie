import type {
  IAutoMovieModelDeclaration,
  IAutoMoviePartAssembly,
  IAutoMoviePartUse,
} from "@automovie/interface";

import { QUADRUPED_BODY_TAIL } from "../quadruped-anatomy/QUADRUPED_BODY_TAIL";
import { QUADRUPED_LIMBS } from "../quadruped-anatomy/QUADRUPED_LIMBS";
import { AutoMovieArchetypePart } from "../../../../primitives/assembly/AutoMovieArchetypePart";
import { scaled } from "../authored-measures/scaled";
import type { IBoneTree } from "../part-templates/IBoneTree";
import { asPartUse } from "../part-templates/asPartUse";
import { declareBoneTree } from "../part-templates/declareBoneTree";
import { forwarded } from "../part-templates/mechanism/forwarded";
import { tinted } from "../part-templates/tinted";
import type { IQuadrupedFigure } from "./IQuadrupedFigure";
import type { IQuadrupedFitting } from "./IQuadrupedFitting";
import type { IQuadrupedPartInput } from "./IQuadrupedPartInput";
import { declareMirrorSymmetry } from "./declareMirrorSymmetry";
import { declareQuadrupedBarrel } from "./declareQuadrupedBarrel";
import { declareQuadrupedHeadBones } from "./declareQuadrupedHeadBones";
import { declareQuadrupedLimbBones } from "./declareQuadrupedLimbBones";
import { declareQuadrupedWearerRings } from "./declareQuadrupedWearerRings";
import { measureQuadrupedFigure } from "./measureQuadrupedFigure";

/**
 * One four-legged animal of any kind, standing square on level ground with the middle of its
 * trunk over the origin, `+Z` ahead and its left on `+X`.
 *
 * Each bone hangs on the one before it and is a public control and port of its name. A pose
 * with the values of both sides exchanged mirrors a symmetrically equipped animal.
 */
export function declareQuadrupedPart(
  input: IQuadrupedPartInput,
): IAutoMoviePartAssembly {
  const figure: IQuadrupedFigure = measureQuadrupedFigure(input);
  const fittings: readonly IQuadrupedFitting[] = input.fittings?.(figure) ?? [];
  const body: Readonly<Record<string, IBoneTree.IBone>> = {
    ...declareQuadrupedBarrel(figure, input),
    ...declareQuadrupedHeadBones(figure, input),
    ...Object.assign(
      {},
      ...QUADRUPED_LIMBS.map((limb) =>
        declareQuadrupedLimbBones(limb, figure, input),
      ),
    ),
  };
  const { coat, tail } = input.colors;
  const tails: ReadonlySet<string> = new Set(QUADRUPED_BODY_TAIL);
  const bones: Record<string, IBoneTree.IBone> = Object.fromEntries(
    Object.entries(body).map(([name, bone]) => [
      name,
      { ...bone, solids: tinted(bone.solids ?? {}, tails.has(name) ? tail : coat) },
    ]),
  );
  for (const { on, bones: more } of fittings) {
    for (const [name, worn] of Object.entries(on ?? {})) {
      const own: IBoneTree.IBone = bones[name]!;
      bones[name] = {
        ...own,
        solids: { ...own.solids, ...worn.solids },
        solidGroups: [...(own.solidGroups ?? []), ...(worn.solidGroups ?? [])],
        ports: { ...own.ports, ...worn.ports },
        sites: { ...own.sites, ...worn.sites },
        mounts: { ...own.mounts, ...worn.mounts },
      };
    }
    Object.assign(bones, more);
  }

  // A symmetry names controls and sites, never ports.
  const names: ReadonlySet<string> = new Set(
    Object.values(bones).flatMap(({ axes, sites }) =>
      Object.keys({ ...axes, ...sites }),
    ),
  );
  const enabled = new Map<string, IAutoMovieModelDeclaration.IExpression<never>>();
  for (const { axes } of Object.values(bones))
    for (const [name, axis] of Object.entries(axes ?? {}))
      if (axis.enabled !== undefined) enabled.set(name, axis.enabled);
  const middle: readonly string[] = Object.entries(bones).flatMap(
    ([name, { axes }]) =>
      /^(left|right)/.test(name)
        ? []
        : Object.keys(axes ?? {}).filter((axis) => axis !== name),
  );
  const symmetric: boolean = !fittings.some((item) => item.asymmetric);
  const pairs: [string, string][] = [];
  const inverted: string[] = [];
  const groups: IAutoMoviePartAssembly.IGroup[] = [];
  const include = (
    key: string,
    condition: IAutoMovieModelDeclaration.IExpression<never>,
    members: readonly [string, string][],
    turns: readonly string[],
  ): void => {
    const { parts, values } = declareMirrorSymmetry(members, turns);
    groups.push({
      index: "coordinate",
      count: { name: key, value: 1, least: 1, reason: "Each moving coordinate has one mirror." },
      enabled: condition,
      atFirst: { symmetries: { mirror: { parts, values } } },
    });
  };
  if (symmetric) {
    for (const left of names) {
      const right = left.replace(/^left/, "right");
      if (right === left || !names.has(right)) continue;
      const a = enabled.get(left);
      const b = enabled.get(right);
      if (a === undefined && b === undefined) pairs.push([left, right]);
      else include(left, scaled<never>(a ?? 1, b ?? 1), [[left, right]], []);
    }
    for (const name of middle) {
      const condition = enabled.get(name);
      if (condition === undefined) inverted.push(name);
      else include(name, condition, [], [name]);
    }
  }
  const couplings = fittings.flatMap((fitting) => fitting.couplings ?? []);
  const skeleton: IAutoMoviePartAssembly = declareBoneTree({
    base: "trunk",
    bones,
    totalKg: input.massKg,
    rig: {
      symmetries: symmetric ? [declareMirrorSymmetry(pairs, inverted)] : undefined,
      ...(couplings.length > 0 ? { couplings } : {}),
    },
  });

  const { bindings, units, laws } = figure.directions;
  // A fitting can depend on a dimension of the body, such as the head's radius.
  const mountDrawn = (
    part: IAutoMoviePartAssembly,
    options: Omit<IAutoMoviePartUse, "part">,
  ): IAutoMoviePartAssembly =>
    AutoMovieArchetypePart.assemble({
      base: "drawn",
      uses: { drawn: AutoMovieArchetypePart.use(part, options) },
      joins: {},
      ...forwarded("drawn", part),
    });
  const fitted = figure.fittings.reduce<IAutoMoviePartAssembly>(
    (part, draw) => mountDrawn(part, draw),
    { ...skeleton, rig: { couplings: skeleton.rig?.couplings } },
  );
  const wearerRings = declareQuadrupedWearerRings(figure);
  const animal: IAutoMoviePartAssembly = {
    ...mountDrawn(fitted, { bindings, draw: { family: "jointFrames", units, laws } }),
    wearerRings,
    rig: { symmetries: skeleton.rig?.symmetries },
    groups,
  };

  // A whole part goes on at the port that waits for it, outside the animal's own mass.
  const attached = Object.entries(input.attachments ?? {});
  if (attached.length === 0) return animal;
  return AutoMovieArchetypePart.assemble({
    base: "animal",
    uses: {
      animal: AutoMovieArchetypePart.use(animal),
      ...Object.fromEntries(attached.map(([port, part]) => [port, asPartUse(part)])),
    },
    joins: Object.fromEntries(
      attached.map(([port]) => [port, AutoMovieArchetypePart.fixed(AutoMovieArchetypePart.ref("animal", port), AutoMovieArchetypePart.ref(port, "base"))]),
    ),
    ...forwarded("animal", animal),
    wearerRings,
  });
}
