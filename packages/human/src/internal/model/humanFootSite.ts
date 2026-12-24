import {
  AutoMovieGeometryHumanoidRings,
  AutoMovieGeometryMeshRayQueryOperations,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieHumanJointName,
  IAutoMovieCompilerModel,
  IAutoMovieCompilerRegistry,
  IAutoMovieHumanInput,
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieResolveHumanoidRingModules,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import { humanFinding } from "./humanFinding";
import { humanObservationFrame } from "./humanObservationFrame";
import { humanPolygonMesh } from "./humanPolygonMesh";

// OpenSim 7e60ab548bd7, Simulation/Model/Station.cpp:44-50,74-78 and
// Simulation/tests/testPoints.cpp:61-85. T carrier rotations are identity.
export function humanFootSite(
  input: IFootSite,
): IAutoMovieResult<Frame, IAutoMovieCompilerRegistry.IRelative<IAutoMovieModelReader.Finding>, null> {
  const { site, observations } = input;
  const side = site.endsWith("Left") ? "left" : "right";
  function read(joint: AutoMovieHumanJointName) {
    const rows = observations.filter(
      (row) => row.posture === "T" && row.joint === joint,
    );
    const item = rows[0];
    const frame = item && humanObservationFrame(item.frame);
    if (rows.length !== 1 || !item?.source.trim() || !frame)
      throw new Error(`Expected one attributed T observation for ${joint}.`);
    return { item, frame };
  }
  try {
    const foot = read(`${side}Foot`);
    const distal = read(`${side}HalluxDistal`);
    const survey = foot.item.foot;
    if (!survey || !distal.item.toward)
      throw new Error("Missing heel plane or hallux endpoint.");
    const heel: Point = foot.frame.point(survey.heel);
    const tip: Point = distal.frame.point(distal.item.toward);
    const axis: Point = { x: tip.x - heel.x, y: 0, z: tip.z - heel.z };
    const length: number = V.length(axis);
    // Detects degenerate or overflowing horizontal heel-to-hallux axis.
    if (length <= 0 || length === Infinity)
      throw new Error("The heel and hallux must define a horizontal axis.");
    const forward: Point = V.scale(axis, 1 / length);
    const instep: boolean = /^(instep|footTop)/.test(site);
    const normal: Point = { x: 0, y: instep ? 1 : -1, z: 0 };
    const ankle: Point = foot.frame.point(foot.item.center);
    let point: Point;
    const toe: boolean = site.startsWith("toe");
    if (instep) {
      const subtalar = read(`${side}Subtalar`);
      const midfoot = read(`${side}Midfoot`);
      const roots = (["Hallux", "Toe2", "Toe3", "Toe4", "Toe5"] as const)
        .map((digit) => read(`${side}${digit}Proximal`));
      if (V.distance(ankle, subtalar.frame.point(subtalar.item.center)) !== 0 ||
          !positive(survey.heelBreadth) || !positive(survey.ballBreadth))
        throw new Error("The ankle pivots or measured foot breadths are inconsistent.");
      function bone(
        { item, frame }: ReturnType<typeof read>, parent: string | null,
      ): IAutoMovieResolveHumanoidRingModules.IBone {
        if (!positive(item.radius))
          throw new Error(`Missing radius on ${item.joint}.`);
        return {
          bone: item.joint,
          parent,
          position: frame.ring(item.center),
          tip: null,
          radius: item.radius / frame.unitsPerMetre,
        };
      }
      const [rear, front] = AutoMovieGeometryHumanoidRings.resolve(
        [
          {
            ...bone(foot, null),
            heel: foot.frame.ring(survey.heel),
            heelMiddle: foot.frame.ring(survey.heelMiddle),
            ballMiddle: foot.frame.ring(survey.ballMiddle),
            heelBreadth: survey.heelBreadth / foot.frame.unitsPerMetre,
            ballBreadth: survey.ballBreadth / foot.frame.unitsPerMetre,
          },
          bone(subtalar, foot.item.joint),
          bone(midfoot, subtalar.item.joint),
          ...roots.map((root) => bone(root, midfoot.item.joint)),
          {
            ...bone(distal, roots[0]!.item.joint),
            tip: distal.frame.ring(distal.item.toward),
          },
        ],
        foot.item.joint,
      );
      if (!rear || !front) throw new Error("Missing foot bands.");
      // The two foot bands share the tread. Join it once so the ray cannot
      // hit an internal cap at the midpoint of the ankle and toes pivot.
      const mesh = humanPolygonMesh({
        ...rear,
        rings: [...rear.rings, ...front.rings.slice(1)],
      });
      const pivot = roots[0]!.frame.point(roots[0]!.item.center);
      const middle = V.prepareLerp(ankle, pivot)(0.5);
      const hit = AutoMovieGeometryMeshRayQueryOperations.createMeshRayCaster(mesh, "linear")
        .allHits([middle.x, heel.y, middle.z], [0, 1, 0], Infinity).at(-1);
      if (!hit || !(hit.distance >
        0))
        throw new Error("No dorsal surface above the measured sole.");
      point = V.subtract({ ...middle, y: heel.y + hit.distance }, ankle);
    } else if (toe) {
      const root = read(`${side}HalluxProximal`);
      const origin: Point = root.frame.point(root.item.center);
      if (!positive(foot.item.radius) || !positive(distal.item.radius))
        throw new Error("Missing ankle or distal hallux radius.");
      const module = AutoMovieGeometryHumanoidRings.resolve(
        [
          {
            bone: foot.item.joint,
            parent: null,
            position: foot.frame.ring(foot.item.center),
            heel: foot.frame.ring(survey.heel),
            tip: null,
            radius: foot.item.radius / foot.frame.unitsPerMetre,
          },
          {
            bone: distal.item.joint,
            parent: root.item.joint,
            position: distal.frame.ring(distal.item.center),
            tip: distal.frame.ring(distal.item.toward),
            radius: distal.item.radius / distal.frame.unitsPerMetre,
          },
        ],
        distal.item.joint,
      )[0];
      const end = module?.rings.at(-1);
      if (!end || !positive(end.depth)) throw new Error("Missing distal ring.");
      // The toe can clear the floor even when the heel and ball are planted.
      const bottom: Point = end.points.reduce((a, b) => a.y < b.y ? a : b);
      point = V.subtract({ x: bottom.z, y: bottom.y, z: bottom.x }, origin);
    } else {
      let station: Point;
      if (site.startsWith("heel")) {
        if (!positive(survey.heelBreadth))
          throw new Error("Missing heel breadth.");
        station = foot.frame.point(survey.heelMiddle);
      } else if (site.startsWith("ball")) {
        if (!positive(survey.ballBreadth))
          throw new Error("Missing metatarsal breadth.");
        station = foot.frame.point(survey.ballMiddle);
        const offset = V.dot(V.subtract(station, heel), forward);
        if (!(offset > 0 &&
          offset < length))
          throw new Error("Ball outside the measured sole.");
      } else if (site.startsWith("sole")) {
        if (!positive(survey.heelBreadth))
          throw new Error("Missing heel breadth.");
        station = V.prepareLerp(foot.frame.point(survey.heelMiddle), tip)(0.5);
      } else throw new Error("Unknown plantar site.");
      point = V.subtract({ ...station, y: heel.y }, ankle);
    }
    // Detects arithmetic overflow in local foot frame coordinates.
    if (V.length(point) === Infinity || V.length(forward) === Infinity)
      throw new Error("Invalid local foot frame.");
    return {
      success: true,
      value: {
        bone: toe ? `${side}Toes` : `${side}Foot`,
        point,
        normal,
        forward,
      },
    };
  } catch (error) {
    return {
      success: false,
      value: null,
      errors: [
        humanFinding(
          "human.humanoidSite",
          "unsupported",
          ["observations"],
          `a measured T surface for ${site}`,
          error instanceof Error ? error.message : "Invalid plantar frame.",
        ),
      ],
    };
  }
}
type Point = IAutoMovieVector3;
type Observation = IAutoMovieHumanInput.IObservation;
type Site = IAutoMovieCompilerModel.IHumanoidSite["site"];

type Frame = IAutoMovieModelProducts.IHumanoidSite;

interface IFootSite {
  readonly site: Site;
  readonly observations: readonly Observation[];
}

function positive(value: number | undefined): value is number {
  return value !== undefined && value > 0;
}
