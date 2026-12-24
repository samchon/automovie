import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalSegment,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanMassGroups } from "../canonical-body/canonical-profile/humanMassGroups";
import { HUMAN_CANONICAL_SOLIDS_DIGIT } from "../canonical-body/canonical-solids/HUMAN_CANONICAL_SOLIDS_DIGIT";
import { humanFinding } from "./humanFinding";
import { humanJointTurns } from "./humanJointTurns";
import type { humanSegmentMasses } from "./humanSegmentMasses";
import type { humanSegmentProperties } from "./humanSegmentProperties";
import { overlappingParts } from "./overlappingParts";

/**
 * Give every part of a person its mass, its centre and its inertia. A weighed
 * part keeps its mass. The others divide what is left of the weight by the
 * prior of Dempster, or follow the weighed parts where no weight is left.
 */
export function humanSegments(
  geometry: Geometry,
  { total: stated, parts }: Measured,
): IAutoMovieResult<Product, Finding, null> {
  const shares: ReadonlyMap<AutoMovieHumanoidBone, number> = distribute(
    geometry,
  );
  const weighed: number = add([...parts.values()].map(({ massKg }) => massKg));
  const rest: AutoMovieHumanoidBone[] = [...shares.keys()].filter(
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
      ...humanFinding("human.humanSegments", "range", [path], expected, reason, value),
      severity: "warning",
    });
  };
  if (parts.size && rest.length) warn("segmentMasses", "a mass for every physical carrier",
    `${rest.length} parts were not weighed. A prior gives their masses.`, rest.join(", "));
  if (stated !== null && total !== stated) warn("massKg", "a weight that agrees with the weighed parts",
    `The weighed parts sum to ${weighed} kg, which the stated ${stated} kg do not fit. The parts keep their masses, and the person weighs ${total} kg.`);
  const segments: IAutoMoviePhysicalSegment[] = [];
  const joints: Product["joints"][number][] = [];
  const sources: string[] = [];
  let centerOfMass: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const { carrier, shapes, properties } of geometry) {
    const { bone, parent, origin } = carrier;
    const observation = parts.get(bone);
    const mass = observation?.massKg ?? unit * shares.get(bone)!;
    // Detects missing or overflowing carrier mass share.
    if (!(mass > 0 && mass < Infinity))
      return { success: false, value: null, errors: [humanFinding(
        "human.humanSegments", "unsupported", ["segmentMasses"],
        "a complete mass distribution", `Missing carrier share for ${bone}.`,
      )] };
    const inertia: IAutoMovieVector3 = V.scale(
      properties.inertia,
      mass / properties.mass,
    );
    const center = V.add(origin, properties.centerOfMass);
    centerOfMass = V.addScaled(centerOfMass, center, mass / total);
    // Detects invalid or overflowing carrier inertia or centre of mass.
    if (
      inertia.x <= 0 ||
      inertia.y <= 0 ||
      inertia.z <= 0 ||
      inertia.x + inertia.y < inertia.z ||
      V.length(inertia) === Infinity ||
      V.length(centerOfMass) === Infinity
    )
      return { success: false, value: null, errors: [humanFinding(
        "human.humanSegments", "range", ["segmentMasses"], "finite mass properties",
        `Unrepresentable centre or inertia for ${bone}.`,
      )] };
    if (parent !== null) joints.push({ parent, child: bone });
    if (observation) sources.push(`${bone}: ${observation.source}`);
    segments.push({
      bone,
      neutral: { position: origin, rotation: Q.identity() },
      shapes,
      mass,
      centerOfMass: properties.centerOfMass,
      inertia,
      inertiaRotation: properties.inertiaRotation,
    });
  }
  const overlaps = overlappingParts(
    geometry.map(({ carrier, shapes }) => ({ ...carrier, shapes })),
    humanJointTurns,
  );
  for (const { a, b, joints: between, depth } of overlaps)
    if (between > 2) warn("observations", "parts that lie apart at rest",
      `${a} and ${b} lie ${millimetres(depth!)} mm in each other at rest, though ${between} joints are between them.`);
  return { success: true, warnings, value: {
    id: "human", segments, mass: total, centerOfMass, joints,
    collisionExclusions: overlaps.map(({ a, b, depth, share }) => ({
      a, b,
      reason: depth === null
        ? `they overlap in ${Math.round(100 * share!)} % of the sampled turns of the two joints between them`
        : `they lie ${millimetres(depth)} mm in each other at rest`,
    })),
    provenance: (parts.size ? "Measured carrier masses. " : "") + (rest.length
      ? "Estimated carrier masses from Dempster fractions (Winter table 4.1), split by collider volume. " : "") + "Centres and inertias assume uniform density within each carrier's " +
      "polygon ring hulls or hand phalanx capsule. " + sources.join(". "),
  } };
}
type Geometry = Extract<ReturnType<typeof humanSegmentProperties>, { success: true }>["value"];
type Measured = Extract<ReturnType<typeof humanSegmentMasses>, { success: true }>["value"];
type Product = IAutoMovieModelProducts.IHumanSegments;

type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

// The property kernels integrated each carrier at unit density. Preserve
// each group's fraction when splitting a hand or foot across its carriers.
function distribute(geometry: Geometry): Map<AutoMovieHumanoidBone, number> {
  const volume = new Map(
    geometry.map(({ carrier, properties }) => [carrier.bone, properties.mass]),
  );
  const hands = (["left", "right"] as const).map((side) =>
    [...volume.keys()].filter((bone) => bone.startsWith(side) &&
      (bone.endsWith("Hand") || HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone))));
  const masses = new Map<AutoMovieHumanoidBone, number>();
  for (const { share, bones } of humanMassGroups(hands)) {
    const own = bones.filter((bone) => volume.has(bone));
    const sum = own.reduce((v, bone) => v + volume.get(bone)!, 0);
    for (const bone of own) masses.set(bone, share * (volume.get(bone)! / sum));
  }
  return masses;
}

function millimetres(metres: number): string {
  return (1000 * metres).toFixed(1);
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
