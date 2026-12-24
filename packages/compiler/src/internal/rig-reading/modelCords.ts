import { AutoMovieGeometryGravity, AutoMovieGeometryMath, AutoMovieGeometryRigidTransform, AutoMovieGeometryVector3 } from "@automovie/geometry";
import type {
  IAutoMovieAffordance,
  IAutoMovieCompiledModel,
  IAutoMovieModelLine,
  IAutoMovieRigLooseCord,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IModelSource } from "./IModelSource";
import type { IModelTree } from "./IModelTree";
import type { IRigFinding } from "./IRigFinding";
import { contactLink } from "./contactLink";
import { cordRest } from "./cordRest";
import { linkParts } from "./linkParts";
import { looseId } from "./looseId";
import { rigLosses } from "./rigLosses";
import { rigidFrame } from "./rigidFrame";

/** The most pieces of one cord. */
const PIECES: number = 32;

/** Where a cord is made fast. */
interface ICordEnd {
  /** Id of the link. */
  readonly link: string;

  /** The place in the model at rest. */
  readonly at: IAutoMovieVector3;
}

/**
 * Make a cord of each line of a model whose matter and length are stated.
 *
 * Its ends stay on the links of what they are fixed to, and at rest it hangs between them
 * in its own length. It is divided into pieces of half the length `(B / w)^(1/3)`, at which
 * a cord of the stiffness `B` and the weight `w` for each metre bends under it, or into 32
 * where that is fewer. A line that makes no cord is named in a warning.
 *
 * A flat line becomes a round cord of the same cross section, because a cord has one
 * stiffness to all sides. What runs on beyond a site is left out with its mass.
 *
 * @param sites The sites of the model, those of a limp part already on it.
 * @param limp Ids of the parts that are matter of their own.
 * @param taken Ids of the links and the sites.
 */
export function modelCords(
  source: IModelSource,
  tree: IModelTree,
  sites: readonly IAutoMovieRigSite[],
  limp: ReadonlySet<string>,
  taken: ReadonlySet<string>,
  report: IRigFinding[],
): readonly IAutoMovieRigLooseCord[] {
  const losses: [name: string, reason: string][] = [];
  const stated: ReadonlySet<string> = new Set((source.statedRig?.loose ?? []).map((part) => part.id));
  const frames: ReadonlyMap<string, IAutoMovieRigidTransform> = new Map(
    source.features.map((feature) => [feature.partId, rigidFrame(feature.frame)]),
  );
  const carriers: ReadonlyMap<string, string> = new Map(
    [...linkParts(source, tree)].flatMap(([link, parts]) => parts.map((part): readonly [string, string] => [part, link])),
  );
  const toRoot = AutoMovieGeometryRigidTransform.preparePoint(
    AutoMovieGeometryRigidTransform.inverse(tree.frames.get(tree.root)!),
  );
  const cords: readonly IAutoMovieRigLooseCord[] = source.lines.flatMap((line): readonly IAutoMovieRigLooseCord[] => {
    if (stated.has(line.id)) return [];
    const cord: IAutoMovieRigLooseCord | string = lay(line);
    if (typeof cord !== "string") return [cord];
    losses.push([line.id, cord]);
    return [];
  });
  report.push(...rigLosses(losses));
  return cords;

  /** Lay a line out, or say why it is no cord. */
  function lay(line: IAutoMovieCompiledModel.ILine): IAutoMovieRigLooseCord | string {
    const { matter, length } = line;
    if (matter === null || length === null) return "A line that states no matter or no length of its own is drawn between its ends only.";
    const mass: number = source.masses[line.id] ?? 0;
    if (mass <= 0) return "A line without a mass is drawn between its ends only.";
    const [from, to] = [endOf(line.from), endOf(line.to)];
    if (from === null || to === null) return "A line that is made fast to no rigid part is drawn between its ends only.";
    const free: number = length - (line.from.overhang ?? 0) - (line.to.overhang ?? 0);
    const density: number = mass / length;
    const rest: readonly IAutoMovieVector3[] | null = free > 0 ? cordRest(from.at, to.at, free, piecesOf(matter, density, free)) : null;
    if (rest === null) return "A line that is shorter than the distance of its ends at rest is drawn between them only.";
    if (free < length) losses.push([line.id, "What a line runs on beyond a site is no part of its cord."]);
    if (line.section !== null) losses.push([line.id, "A flat line is a round cord of the same cross section."]);
    return {
      type: "cord",
      id: looseId(line.id, taken),
      closed: false,
      rest: Float64Array.from(rest.flatMap((point) => AutoMovieGeometryVector3.toTuple(toRoot(point)))),
      fixed: fixedBy(from.link, to.link, rest.length - 1),
      material: `${line.id}#surface`,
      radius: line.section === null ? line.radius! : Math.sqrt((line.section.width * line.section.thickness) / Math.PI),
      density,
      stretch: matter.stretch,
      bend: matter.bend,
      twist: matter.twist,
      damping: matter.damping,
    };
  }

  /** Where an end is made fast, or `null` where nothing rigid holds it. */
  function endOf(end: IAutoMovieCompiledModel.ILineEnd): ICordEnd | null {
    if (end.type === "affordance") {
      const contact: IAutoMovieAffordance | undefined = source.affordances.find((one) => one.id === end.affordance);
      if (contact === undefined) return null;
      const id: string = tree.frames.has(contact.id) ? `${contact.id}#contact` : contact.id;
      if (sites.some((site) => site.id === id && site.on.type === "loose")) return null;
      return { link: contactLink(contact, source.joints, tree), at: contact.frame.translation };
    }
    if (end.part === null) return { link: tree.root, at: end.at };
    const link: string | undefined = carriers.get(end.part);
    const frame: IAutoMovieRigidTransform | undefined = frames.get(end.part);
    if (link === undefined || frame === undefined || limp.has(end.part)) return null;
    return { link, at: AutoMovieGeometryRigidTransform.preparePoint(frame)(end.at) };
  }
}

/** The number of pieces of a cord, at least two, so that it can hang. */
function piecesOf({ bend }: IAutoMovieModelLine.IMatter, density: number, length: number): number {
  const cell: number = AutoMovieGeometryMath.pow(bend / (density * AutoMovieGeometryGravity.STANDARD), 1 / 3) / 2;
  return cell * PIECES <= length ? PIECES : Math.max(2, Math.ceil(length / cell));
}

/** The first and the last point on their links. */
function fixedBy(from: string, to: string, last: number): readonly IAutoMovieRigLooseMatter.IFixed[] {
  if (from === to) return [{ link: from, points: Uint32Array.of(0, last) }];
  return [{ link: from, points: Uint32Array.of(0) }, { link: to, points: Uint32Array.of(last) }];
}
