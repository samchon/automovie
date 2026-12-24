import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelReader,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanMassGroups } from "../canonical-body/canonical-profile/humanMassGroups";
import { HUMAN_PHALANGES } from "./HUMAN_PHALANGES";
import type { IHumanSegment } from "./IHumanSegment";
import type { IHumanSegments } from "./IHumanSegments";
import { humanFinding } from "./humanFinding";
import type { humanSegmentMasses } from "./humanSegmentMasses";
import type { humanSegmentProperties } from "./humanSegmentProperties";
import { overlappingParts } from "./overlappingParts";

/**
 * Give every part of a person its mass, its centre and its inertia. A weighed
 * part keeps its mass. The others divide what is left of the weight by the
 * prior of Dempster, or follow the weighed parts where no weight is left.
 *
 * Centres and inertias assume one density within each part, over the hulls of its polygon rings or
 * the capsule of its phalanx.
 */
export function humanSegments(
  geometry: Geometry,
  { total: stated, parts }: Measured,
): IAutoMovieResult<IHumanSegments, Finding, null> {
  const shares: ReadonlyMap<string, number> = distribute(
    geometry,
  );
  const weighed: number = add([...parts.values()].map(({ massKg }) => massKg));
  const rest: string[] = [...shares.keys()].filter(
    (bone) => !parts.has(bone),
  );
  const restShare: number = add(rest.map((bone) => shares.get(bone)!));
  const partShare: number = add(
    [...parts.keys()].map((bone) => shares.get(bone)!),
  );
  const left: number = stated === null ? 0 : stated - weighed;
  // Whole parts of binary64 sums differ by rounding only.
  const same: boolean = stated !== null &&
    Math.abs(left) <= 2 * Number.EPSILON * parts.size * stated;
  const unit: number = left > 0 && !same || parts.size === 0
    ? left / restShare
    : weighed / partShare;
  const total: number = stated !== null && (rest.length ? left > 0 && !same : same)
    ? stated
    : weighed + (rest.length ? unit * restShare : 0);
  const warnings: Finding[] = [];
  const warn = (
    path: string,
    expected: string,
    reason: string,
    value: string | null = null,
  ): void => {
    warnings.push({
      ...humanFinding("human.segments", "range", [path], expected, reason, value),
      severity: "warning",
    });
  };
  if (parts.size && rest.length) warn("segmentMasses", "a mass for every physical carrier",
    `${rest.length} parts were not weighed. A prior gives their masses.`, rest.join(", "));
  if (stated !== null && total !== stated) warn("massKg", "a weight that agrees with the weighed parts",
    `The weighed parts sum to ${weighed} kg, which the stated ${stated} kg do not fit. The parts keep their masses, and the person weighs ${total} kg.`);
  const segments: IHumanSegment[] = [];
  for (const { carrier: { bone }, properties } of geometry) {
    const mass = parts.get(bone)?.massKg ?? unit * shares.get(bone)!;
    // Detects missing or overflowing carrier mass share.
    if (!(mass > 0 && mass < Infinity))
      return { success: false, value: null, errors: [humanFinding(
        "human.segments", "unsupported", ["segmentMasses"],
        "a complete mass distribution", `Missing carrier share for ${bone}.`,
      )] };
    const inertia: IAutoMovieVector3 = V.scale(
      properties.inertia,
      mass / properties.mass,
    );
    // Detects invalid or overflowing carrier inertia or centre of mass.
    if (
      inertia.x <= 0 ||
      inertia.y <= 0 ||
      inertia.z <= 0 ||
      inertia.x + inertia.y < inertia.z ||
      V.length(inertia) === Infinity ||
      V.length(properties.centerOfMass) === Infinity
    )
      return { success: false, value: null, errors: [humanFinding(
        "human.segments", "range", ["segmentMasses"], "finite mass properties",
        `Unrepresentable centre or inertia for ${bone}.`,
      )] };
    segments.push({
      bone,
      mass,
      centerOfMass: properties.centerOfMass,
      inertia,
      inertiaRotation: properties.inertiaRotation,
    });
  }
  const overlaps = overlappingParts(
    geometry.map(({ carrier, shapes }) => ({ ...carrier, shapes })),
  );
  for (const { a, b, joints: between, depth } of overlaps)
    if (between > 2) warn("observations", "parts that lie apart at rest",
      `${a} and ${b} lie ${(1000 * depth!).toFixed(1)} mm in each other at rest, though ${between} joints are between them.`);
  return { success: true, warnings, value: { segments, mass: total } };
}
type Geometry = Extract<ReturnType<typeof humanSegmentProperties>, { success: true }>["value"];
type Measured = Extract<ReturnType<typeof humanSegmentMasses>, { success: true }>["value"];

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

// The property kernels integrated each carrier at unit density. Preserve
// each group's fraction when splitting a hand or foot across its carriers.
function distribute(geometry: Geometry): Map<string, number> {
  const volume = new Map(
    geometry.map(({ carrier, properties }) => [carrier.bone, properties.mass]),
  );
  const hands = (["left", "right"] as const).map((side) =>
    [...volume.keys()].filter((bone) =>
      bone === `${side}Hand` || HUMAN_PHALANGES.get(bone)?.side === side));
  const masses = new Map<string, number>();
  for (const { share, bones } of humanMassGroups(hands)) {
    const own = bones.filter((bone) => volume.has(bone));
    const sum = own.reduce((v, bone) => v + volume.get(bone)!, 0);
    for (const bone of own) masses.set(bone, share * (volume.get(bone)! / sum));
  }
  return masses;
}

/**
 * Neumaier summation for positive terms, as in `dsumkbn` of stdlib.
 *
 * @reference https://github.com/stdlib-js/blas/blob/12744ed19ca7/ext/base/dsumkbn/lib/ndarray.js
 */
function add(terms: readonly number[]): number {
  let [sum, correction]: [number, number] = [0, 0];
  for (const term of terms) {
    const next: number = sum + term;
    correction += sum >= term ? (sum - next) + term : (term - next) + sum;
    sum = next;
  }
  return sum + correction;
}
