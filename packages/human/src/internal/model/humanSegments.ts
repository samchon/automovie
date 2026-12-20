import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  AutoMovieHumanoidBone,
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalProfile,
  IAutoMoviePhysicalSegment,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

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
    if (mass === undefined || !(mass > 0 && Number.isFinite(mass)))
      return { success: false, value: null, errors: [humanFinding(
        "human.humanSegments", "unsupported", ["segmentMasses"],
        "a complete mass distribution", `Missing carrier share for ${bone}.`,
      )] };
    const inertia: IAutoMovieVector3 = V.scale(properties.inertia, mass / properties.mass);
    const center = V.add(origin, properties.centerOfMass);
    centerOfMass = V.addScaled(centerOfMass, center, mass / total);
    if (!(inertia.x > 0 && inertia.y > 0 && inertia.z > 0 &&
          inertia.x + inertia.y >= inertia.z && Number.isFinite(V.length(inertia)) &&
          Number.isFinite(V.length(centerOfMass))))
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
  const collisionExclusions: IAutoMoviePhysicalProfile.ICollisionExclusion[] =
    exclusions(segments, joints);
  return { success: true, value: {
    id: "human", segments, mass: total, centerOfMass, joints,
    ...(collisionExclusions.length ? { collisionExclusions } : {}),
    provenance: (estimated
      ? "Estimated carrier masses from Dempster fractions (Winter table 4.1), split by collider volume. "
      : "Measured carrier masses. ") + "Centres and inertias assume uniform density within each carrier's " +
      "polygon ring hulls or hand phalanx capsule. " + sources.join(". "),
  } };
}

/**
 * Emit the polygon figure's structural non-adjacent exclusions for the
 * carriers present in this body, matching `humanCanonicalProfileBuild`.
 * Adjacent parent-child joints are already filtered via `joints`.
 */
function exclusions(
  segments: readonly IAutoMoviePhysicalSegment[],
  joints: readonly Product["joints"][number][],
): IAutoMoviePhysicalProfile.ICollisionExclusion[] {
  const present: Set<string> = new Set(segments.map(({ bone }) => bone));
  const linked = (a: string, b: string): boolean =>
    joints.some(({ parent, child }) =>
      (parent === a && child === b) || (parent === b && child === a));
  const out: IAutoMoviePhysicalProfile.ICollisionExclusion[] = [];
  function add(a: string, b: string, reason: string): void {
    if (present.has(a) && present.has(b) && !linked(a, b)) out.push({ a, b, reason });
  }
  for (const side of ["left", "right"] as const) {
    add(
      "spine",
      `${side}UpperArm`,
      "the upper arm's root crosses the trunk ring the chest shares with the abdomen at the shoulder",
    );
    add(
      `${side}LowerArm`,
      `${side}ThumbMetacarpal`,
      "the thumb's carpometacarpal joint sits at the wrist, so the metacarpal's base meets the forearm's distal end across the wrist's range",
    );
  }
  add(
    "leftUpperLeg",
    "rightUpperLeg",
    "both thigh roots cross the midline between the hip joints",
  );
  for (const side of ["left", "right"] as const) {
    const hand: string[] = segments
      .map(({ bone }) => bone)
      .filter((bone) => bone.startsWith(side) &&
        (bone.endsWith("Hand") || HUMAN_CANONICAL_SOLIDS_DIGIT.test(bone)));
    for (let i = 0; i < hand.length; ++i)
      for (let j = i + 1; j < hand.length; ++j)
        add(
          hand[i]!,
          hand[j]!,
          "the palm and digits of one hand touch at rest; finger contact is the grasp's",
        );
  }
  return out;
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
