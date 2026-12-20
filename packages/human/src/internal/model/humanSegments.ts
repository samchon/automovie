import { AutoMovieGeometryQuaternion as Q, AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type {
  IAutoMovieCompilerRegistry,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMoviePhysicalSegment,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import type { humanSegmentProperties } from "./humanSegmentProperties";
import type { humanSegmentMasses } from "./humanSegmentMasses";

type Geometry = Extract<ReturnType<typeof humanSegmentProperties>, { success: true }>["value"];
type Measured = Extract<ReturnType<typeof humanSegmentMasses>, { success: true }>["value"];
type Product = IAutoMovieModelProducts.IHumanSegments;
type Finding = IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>;

export function humanSegments(
  geometry: Geometry,
  measured: Measured,
): IAutoMovieResult<Product, Finding, null> {
  const segments: IAutoMoviePhysicalSegment[] = [];
  const joints: Product["joints"][number][] = [];
  const sources: string[] = [];
  let centerOfMass: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
  for (const [index, { carrier, shapes, properties }] of geometry.entries()) {
    const { bone, parent, origin } = carrier;
    const observation = measured.ordered[index]!;
    const mass = observation.massKg;
    const inertia: IAutoMovieVector3 = V.scale(properties.inertia, mass / properties.mass);
    const center = V.add(origin, properties.centerOfMass);
    centerOfMass = V.addScaled(centerOfMass, center, mass / measured.mass);
    if (!(inertia.x > 0 && inertia.y > 0 && inertia.z > 0 &&
          inertia.x + inertia.y >= inertia.z && Number.isFinite(V.length(inertia)) &&
          Number.isFinite(V.length(centerOfMass))))
      return { success: false, value: null, errors: [humanFinding(
        "human.humanSegments", "range", ["segmentMasses"], "finite mass properties",
        `Unrepresentable centre or inertia for ${bone}.`,
      )] };
    if (parent !== null) joints.push({ parent, child: bone });
    sources.push(`${bone}: ${observation.source}`);
    segments.push({
      bone, neutral: { position: origin, rotation: Q.identity() }, shapes, mass,
      centerOfMass: properties.centerOfMass, inertia, inertiaRotation: properties.inertiaRotation,
    });
  }
  return { success: true, value: {
    id: "human", segments, mass: measured.mass, centerOfMass, joints,
    provenance: "Measured carrier masses. Centres and inertias assume uniform density within each carrier's " +
      "polygon ring hulls or hand phalanx capsule. " + sources.join(". "),
  } };
}
