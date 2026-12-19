import {
  AutoMovieCoreIllinois,
  AutoMovieCoreSolidVector,
  AutoMovieCoreViewSection,
} from "@automovie/core";
import type {
  AutoMovieVector3Tuple,
  IAutoMovieHumanDigitWalk,
  IAutoMovieHumanHandAttachment,
  IAutoMovieHumanHandParent,
  IAutoMovieViewPart,
  IAutoMovieViewSection,
} from "@automovie/interface";

import { humanHandParentReadLocate } from "../hand-parent-read/humanHandParentReadLocate";
import { humanHandParentReadSection } from "../hand-parent-read/humanHandParentReadSection";
import { humanHandVectorAcross } from "../hand-vector/humanHandVectorAcross";

/**
 * Consume the parent's actual chord and whole fullness for the proximal skin.
 * The root closure may move along the same first-bone line into the parent;
 * generating skeletal joints and all distal joint/skin apex positions stay.
 */
export function humanHandAttachmentAttach(
  parent: IAutoMovieHumanHandParent.IOutput,
  input: IAutoMovieHumanDigitWalk.IInput,
): IAutoMovieHumanHandAttachment.IAttached {
  const joint: AutoMovieVector3Tuple = input.centres[0]!;
  const first: AutoMovieVector3Tuple = input.centres[1]!;
  const length: number = AutoMovieCoreSolidVector.norm(
    AutoMovieCoreSolidVector.sub(first, joint),
  );
  if (length <= 0)
    throw new Error(`The ${input.name} first bone has no direction`);
  const tangent: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.scale(
    AutoMovieCoreSolidVector.sub(first, joint),
    1 / length,
  );
  const u: AutoMovieVector3Tuple = humanHandVectorAcross(input.dorsal, tangent);
  if (AutoMovieCoreSolidVector.norm(u) <= 0)
    throw new Error(`No actual dorsal frame for ${input.name}`);
  const v: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.cross(u, tangent);
  const near: IAutoMovieHumanDigitWalk.ISiteLaw = input.law("joint 1");
  const shaft: IAutoMovieHumanDigitWalk.ISiteLaw = input.law("shaft 0");
  const { reading, jointSection }: Placement = place(
    parent,
    joint,
    tangent,
    length,
    { u, v, breadth: near.breadth },
    input.name,
  );
  const {
    root,
    section,
    dorsalChord,
    quarterRays,
    phases,
    quarters,
    shoulders,
    reach,
  }: Reading = reading;
  const chordV: [number, number] = chord(section);
  const lower: number = dorsalChord.lower.ordinate;
  const upper: number = dorsalChord.upper.ordinate;
  // ESTIMATE: bury the first regular section inside the palm. A
  // homothety by 1/sqrt(2) halves the section area and preserves the
  // dorsal split and quarter shapes. The placement brings every side and
  // quarter of the unscaled section within the parent where the first-bone
  // line allows; where it does not, the homothety shrinks by the shortfall
  // so the section still lies inside. Limit it further to the measured
  // shaft envelope. The original chord itself touches the parent at both
  // ends and leaves no inward support for tracing the fold.
  const inset: number = Math.min(
    Math.SQRT1_2 * Math.min(1, reach),
    shaft.depth / (upper - lower),
    shaft.breadth / near.breadth,
  );
  const physical2: boolean = [
    section,
    dorsalChord.lower.inside,
    dorsalChord.upper.inside,
    ...quarterRays.map(
      (
        ray: IAutoMovieHumanHandAttachment.IEdge,
      ): IAutoMovieHumanHandAttachment.ISection => ray.inside,
    ),
  ].every(
    (reading: IAutoMovieHumanHandAttachment.ISection): boolean =>
      reading.jets.success && reading.axisJet !== null,
  );
  const proximal: IAutoMovieHumanHandAttachment.IConnection["proximal"] = {
    breadth: near.breadth * inset,
    depth: (upper - lower) * inset,
    dorsal: upper / (upper - lower),
    shoulder: shoulders[0],
    shoulders,
    ...(physical2
      ? {
          jets: [0, 1, 2, 3].map((): { first: number; second: number } => ({
            first: 0,
            second: 0,
          })) as NonNullable<IAutoMovieHumanDigitWalk.ISiteLaw["jets"]>,
          shoulderJets: [0, 1, 2, 3].map(
            (): { first: number; second: number } => ({
              first: 0,
              second: 0,
            }),
          ) as IAutoMovieViewPart.IQuarters<IAutoMovieViewPart.IKnot["jet"]>,
        }
      : {}),
  };
  const attachment: IAutoMovieHumanHandAttachment.IConnection = {
    name: input.name,
    parent,
    joint,
    jointSection,
    root,
    section,
    chordV,
    dorsalChord,
    quarterRays,
    childFrame: { u, v, tangent },
    phases,
    quarters,
    parameterMap: {
      parentStation: section.station,
      depthStations: [
        dorsalChord.lower.inside.station,
        dorsalChord.upper.inside.station,
      ],
      quarterStations: quarterRays.map(
        (ray: IAutoMovieHumanHandAttachment.IEdge): number =>
          ray.inside.station,
      ) as IAutoMovieHumanHandAttachment.Quarters,
      first: 0,
      second: 0,
    },
    proximal,
    measuredShaft: shaft,
  };
  return {
    ...input,
    centres: [root, ...input.centres.slice(1)],
    attachment,
    law: (site: string): IAutoMovieHumanDigitWalk.ISiteLaw =>
      site === "base" ? attachment.proximal : input.law(site),
  };
}

/**
 * Selected skin datum and the original joint's separate coordinate
 * availability.
 */
interface Placement {
  /**
   * The parent read about the supported source skin root.
   */
  reading: Reading;
  /**
   * Original anatomical joint coordinate, with unavailability preserved.
   */
  jointSection: IAutoMovieHumanHandAttachment.ISection | null;
}

/**
 * The child frame a root is read in, with the measured knuckle breadth.
 */
interface Frame {
  u: AutoMovieVector3Tuple;
  v: AutoMovieVector3Tuple;
  breadth: number;
}

/**
 * The parent's boundary about one candidate root, read along the child's
 * dorsal axis and quarter rays.
 */
interface Reading {
  /**
   * Candidate source skin root, calibration mm.
   */
  root: AutoMovieVector3Tuple;
  /**
   * Actual parent material section at that root.
   */
  section: IAutoMovieHumanHandAttachment.ISection;
  dorsalChord: IAutoMovieHumanHandAttachment.IConnection["dorsalChord"];
  quarterRays: IAutoMovieHumanHandAttachment.IConnection["quarterRays"];
  phases: IAutoMovieHumanHandAttachment.Quarters;
  quarters: [number, number, number, number];
  shoulders: IAutoMovieHumanHandAttachment.Quarters;
  /**
   * Least ratio of the parent's exit to the unscaled first section's radius
   * over both sides across the dorsal axis and the four quarter rays; at
   * least 1 where that whole section lies inside the parent.
   */
  reach: number;
}

/**
 * The parent depth chord is along +v at fixed radial +u, not the old +u span.
 */
function chord(
  section: IAutoMovieHumanHandAttachment.ISection,
): [number, number] {
  const shape: IAutoMovieViewSection.ISection =
    humanHandParentReadSection(section.values);
  const across: number = section.local[0];
  if (
    across <= -section.values.extents[2]! ||
    across >= section.values.extents[0]!
  )
    throw new Error(
      "The hand attachment is outside the actual radial supports",
    );
  function horizontal(phase: number): number {
    return AutoMovieCoreViewSection.radius(shape, phase)[0] * Math.cos(phase);
  }
  const result: number[] = [];
  for (const from of [0, Math.PI]) {
    const phase: number | null = AutoMovieCoreIllinois.root(
      (angle: number): number => horizontal(angle) - across,
      from,
      from + Math.PI,
      1e-9,
      100,
    );
    if (phase === null || Math.abs(horizontal(phase) - across) > 1e-7)
      throw new Error("The actual hand-parent depth chord failed its residual");
    result.push(
      AutoMovieCoreViewSection.radius(shape, phase)[0] * Math.sin(phase),
    );
  }
  return [Math.min(...result), Math.max(...result)];
}

/**
 * Bracket an actual parent exit along one child-depth ray, including the
 * parent's changing planes.
 *
 * The search bisects on its own rather than calling
 * `AutoMovieCoreMath.bracketedCrossing`, for two reasons. A reading may be
 * unavailable where the parent has no normal coordinate, and the bisection
 * treats it as outside; the engine crossing needs a numeric reading at every
 * probe. The caller also consumes the parent sections read at both bracket
 * ends, which the engine crossing does not return. The bisection stops at a
 * 1e-7 mm bracket and refuses after 96 halvings instead of returning an
 * unconverged bracket.
 *
 * @returns Null where an unavailable normal coordinate hides the boundary
 *   from the root.
 */
function edge(
  parent: IAutoMovieHumanHandParent.IOutput,
  root: AutoMovieVector3Tuple,
  direction: AutoMovieVector3Tuple,
  initial: IAutoMovieHumanHandAttachment.ISection,
  sign: 1 | -1,
): IAutoMovieHumanHandAttachment.IEdge | null {
  function at(distance: number): IAutoMovieHumanHandAttachment.ISection | null {
    return humanHandParentReadLocate(
      parent,
      AutoMovieCoreSolidVector.add(
        root,
        AutoMovieCoreSolidVector.scale(direction, distance),
      ),
    );
  }
  let low: number = 0;
  let high: number = Math.min(...initial.values.extents);
  let inside: IAutoMovieHumanHandAttachment.ISection = initial;
  let outside: IAutoMovieHumanHandAttachment.ISection | null = at(high);
  for (let step: number = 0; outside !== null && outside.margin > 0; step++) {
    if (step === 64)
      throw new Error("The actual hand-parent ray has no exit bracket");
    low = high;
    inside = outside;
    high *= 2;
    outside = at(high);
  }
  if (outside === null) {
    for (const station of parent.domain) {
      const pole: IAutoMovieHumanHandAttachment.ISection | null =
        humanHandParentReadLocate(parent, parent.part.axis.at(station).origin);
      if (pole?.kind !== "pole") continue;
      const delta: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.sub(
        pole.frame.origin,
        root,
      );
      const distance: number = AutoMovieCoreSolidVector.dot(delta, direction);
      if (
        distance >= low &&
        distance <= high &&
        AutoMovieCoreSolidVector.norm(
          AutoMovieCoreSolidVector.sub(
            delta,
            AutoMovieCoreSolidVector.scale(direction, distance),
          ),
        ) <= 1e-9
      ) {
        high = distance;
        outside = pole;
        break;
      }
    }
  }
  for (let step: number = 0; outside === null; step++) {
    // No qualified boundary before an unavailable normal coordinate.
    if (step === 96 || high - low <= 1e-7) return null;
    const middle: number = (low + high) / 2;
    const reading: IAutoMovieHumanHandAttachment.ISection | null = at(middle);
    if (reading === null) high = middle;
    else if (reading.margin > 0) {
      low = middle;
      inside = reading;
    } else {
      high = middle;
      outside = reading;
    }
  }
  for (let step: number = 0; high - low > 1e-7; step++) {
    if (step === 96)
      throw new Error("The actual hand-parent exit bracket did not converge");
    const middle: number = (low + high) / 2;
    const reading: IAutoMovieHumanHandAttachment.ISection | null = at(middle);
    // The boundary bracket contains an unavailable normal coordinate.
    if (reading === null) return null;
    if (reading.margin > 0) {
      low = middle;
      inside = reading;
    } else {
      high = middle;
      outside = reading;
    }
  }
  return {
    direction: AutoMovieCoreSolidVector.scale(direction, sign),
    ordinate: (sign * (low + high)) / 2,
    bracket: [sign * low, sign * high],
    inside,
    outside,
  };
}

/**
 * Keep a joint that is a qualified interior skin start, one about which the
 * whole unscaled first section lies inside the parent; otherwise take the
 * first such candidate on its proximal first-bone extension, or the one that
 * comes closest when none qualifies.
 */
function place(
  parent: IAutoMovieHumanHandParent.IOutput,
  joint: AutoMovieVector3Tuple,
  tangent: AutoMovieVector3Tuple,
  length: number,
  frame: Frame,
  name: string,
): Placement {
  const jointSection: IAutoMovieHumanHandAttachment.ISection | null =
    humanHandParentReadLocate(parent, joint);
  let best: Reading | null = null;
  for (let index: number = 0; index <= 64; index++) {
    const point: AutoMovieVector3Tuple =
      index === 0
        ? joint
        : AutoMovieCoreSolidVector.add(
            joint,
            AutoMovieCoreSolidVector.scale(tangent, (-length * index) / 64),
          );
    const section: IAutoMovieHumanHandAttachment.ISection | null =
      index === 0 ? jointSection : humanHandParentReadLocate(parent, point);
    if (section === null || !(section.margin > 0)) continue;
    const reading: Reading | null = read(parent, point, section, frame);
    if (reading === null) continue;
    if (reading.reach >= 1) return { reading, jointSection };
    if (best === null || reading.reach > best.reach) best = reading;
  }
  if (best === null)
    throw new Error(
      `The ${name} first-bone line has no supported interior arm/palm attachment`,
    );
  return { reading: best, jointSection };
}

/**
 * Read the parent about a candidate root: its dorsal chord, its quarter rays
 * and fullness, and how far the unscaled first section reaches inside it.
 * The unscaled section takes the parent's own dorsal chord, the measured
 * knuckle breadth and the parent's quarter shoulders, in the child chart
 * (u, v = u x t) that the quarter rays are read in.
 *
 * @returns Null where the parent's chord does not hold the dorsal axis or an
 *   unavailable normal coordinate hides a boundary the rays read.
 */
function read(
  parent: IAutoMovieHumanHandParent.IOutput,
  root: AutoMovieVector3Tuple,
  section: IAutoMovieHumanHandAttachment.ISection,
  { u, v, breadth }: Frame,
): Reading | null {
  const lowerEdge: IAutoMovieHumanHandAttachment.IEdge | null = edge(
    parent,
    root,
    AutoMovieCoreSolidVector.scale(u, -1),
    section,
    -1,
  );
  const upperEdge: IAutoMovieHumanHandAttachment.IEdge | null = edge(
    parent,
    root,
    u,
    section,
    1,
  );
  if (lowerEdge === null || upperEdge === null) return null;
  const dorsalChord: IAutoMovieHumanHandAttachment.IConnection["dorsalChord"] =
    { lower: lowerEdge, upper: upperEdge };
  const lower: number = dorsalChord.lower.ordinate;
  const upper: number = dorsalChord.upper.ordinate;
  if (lower >= 0 || upper <= 0) return null;
  const rays: (IAutoMovieHumanHandAttachment.IEdge | null)[] = [
    0, 1, 2, 3,
  ].map((q: number): IAutoMovieHumanHandAttachment.IEdge | null => {
    const phi: number = ((q + 0.5) * Math.PI) / 2;
    const direction: AutoMovieVector3Tuple = AutoMovieCoreSolidVector.add(
      AutoMovieCoreSolidVector.scale(u, Math.cos(phi)),
      AutoMovieCoreSolidVector.scale(v, Math.sin(phi)),
    );
    return edge(parent, root, direction, section, 1);
  });
  if (rays.some((ray): boolean => ray === null)) return null;
  const quarterRays: IAutoMovieHumanHandAttachment.IConnection["quarterRays"] =
    rays as IAutoMovieHumanHandAttachment.IConnection["quarterRays"];
  const phases: IAutoMovieHumanHandAttachment.Quarters = quarterRays.map(
    (ray: IAutoMovieHumanHandAttachment.IEdge): number => {
      const angle: number = Math.atan2(
        ray.inside.local[1],
        ray.inside.local[0],
      );
      return angle < 0 ? angle + 2 * Math.PI : angle;
    },
  ) as IAutoMovieHumanHandAttachment.Quarters;
  const quarters: [number, number, number, number] = phases.map(
    (phase: number): number => Math.floor(phase / (Math.PI / 2)) % 4,
  ) as [number, number, number, number];
  const shoulders: IAutoMovieHumanHandAttachment.Quarters = quarterRays.map(
    (ray: IAutoMovieHumanHandAttachment.IEdge, q: number): number =>
      ray.inside.values.shoulders[quarters[q]!]!,
  ) as IAutoMovieHumanHandAttachment.Quarters;
  const reference: IAutoMovieViewSection.ISection =
    AutoMovieCoreViewSection.bare(
      { extents: [upper, breadth / 2, -lower, breadth / 2] },
      shoulders,
    );
  // The dorsal chord fills its own two sides; the knuckle breadth and the
  // quarters may reach past the parent's edge.
  const sides: (IAutoMovieHumanHandAttachment.IEdge | null)[] = [1, -1].map(
    (side: number): IAutoMovieHumanHandAttachment.IEdge | null =>
      edge(
        parent,
        root,
        AutoMovieCoreSolidVector.scale(v, side),
        section,
        side as 1 | -1,
      ),
  );
  if (sides.some((side): boolean => side === null)) return null;
  const reaches: readonly number[] = quarterRays.map(
    (ray: IAutoMovieHumanHandAttachment.IEdge, q: number): number =>
      ray.ordinate /
      AutoMovieCoreViewSection.radius(reference, ((q + 0.5) * Math.PI) / 2)[0],
  );
  return {
    root,
    section,
    dorsalChord,
    quarterRays,
    phases,
    quarters,
    shoulders,
    reach: Math.min(
      ...sides.map(
        (side: IAutoMovieHumanHandAttachment.IEdge | null): number =>
          Math.abs(side!.ordinate) / (breadth / 2),
      ),
      ...reaches,
    ),
  };
}
