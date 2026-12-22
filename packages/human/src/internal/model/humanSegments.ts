import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalSegment,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanAnatomicalExclusions } from "../canonical-body/canonical-profile/humanAnatomicalExclusions";
import { humanMassGroups } from "../canonical-body/canonical-profile/humanMassGroups";
import { HUMAN_CANONICAL_SOLIDS_DIGIT } from "../canonical-body/canonical-solids/HUMAN_CANONICAL_SOLIDS_DIGIT";
import { humanFinding } from "./humanFinding";
import type { humanSegmentProperties } from "./humanSegmentProperties";
import type { humanSegmentMasses } from "./humanSegmentMasses";

type Geometry = Extract<ReturnType<typeof humanSegmentProperties>, { success: true }>["value"];
type Measured = Extract<ReturnType<typeof humanSegmentMasses>, { success: true }>["value"];
type Product = IAutoMovieModelProducts.IHumanSegments;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

export function humanSegments(
  geometry: Geometry,
  measured: Measured | number,
): IAutoMovieResult<Product, Finding, null> {
  const total = typeof measured === "number" ? measured : measured.mass;
  const estimated = typeof measured === "number" ? distribute(geometry, total) : undefined;
  const segments: IAutoMoviePhysicalSegment[] = [];
  const joints: Product["joints"][number][] = [];
  const sources: string[] = [];
  let centerOfMass: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [index, { carrier, shapes, properties }] of geometry.entries()) {
    const { bone, parent, origin } = carrier;
    const observation = typeof measured === "number" ? undefined : measured.ordered[index];
    const mass = observation?.massKg ?? estimated?.get(bone);
    // Detects missing or overflowing carrier mass share.
    if (mass === undefined || mass <= 0 || mass === Infinity)
      return { success: false, value: null, errors: [humanFinding(
        "human.humanSegments", "unsupported", ["segmentMasses"],
        "a complete mass distribution", `Missing carrier share for ${bone}.`,
      )] };
    const inertia: IAutoMovieVector3 = V.scale(properties.inertia, mass / properties.mass);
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
      bone, neutral: { position: origin, rotation: Q.identity() }, shapes, mass,
      centerOfMass: properties.centerOfMass, inertia, inertiaRotation: properties.inertiaRotation,
    });
  }
  return { success: true, value: {
    id: "human", segments, mass: total, centerOfMass, joints,
    collisionExclusions: humanAnatomicalExclusions(new Set(segments.map(({ bone }) => bone))),
    provenance: (estimated
      ? "Estimated carrier masses from Dempster fractions (Winter table 4.1), split by collider volume. "
      : "Measured carrier masses. ") + "Centres and inertias assume uniform density within each carrier's " +
      "polygon ring hulls or hand phalanx capsule. " + sources.join(". "),
  } };
}

// The property kernels integrated each carrier at unit density. Preserve
// each group's fraction when splitting a hand or foot across its carriers.
function distribute(geometry: Geometry, total: number): Map<AutoMovieHumanoidBone, number> {
  const volume = new Map(geometry.map(({ carrier, properties }) => [carrier.bone, properties.mass]));
  const hands = (["left", "right"] as const).map((side) =>
    [...volume.keys()].filter((bone) => bone.startsWith(side) &&
      (bone.endsWith("Hand") || HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone))));
  const masses = new Map<AutoMovieHumanoidBone, number>();
  for (const { share, bones } of humanMassGroups(hands)) {
    const sum = bones.reduce((v, bone) => v + (volume.get(bone) ?? 0), 0);
    for (const bone of bones) masses.set(bone, total * share * (volume.get(bone)! / sum));
  }
  return masses;
}
