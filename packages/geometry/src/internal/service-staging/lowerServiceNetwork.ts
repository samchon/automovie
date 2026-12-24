import type {
  IAutoMovieConstraintError,
  IAutoMovieGeometryError,
  IAutoMovieLowerServiceNetwork,
  IAutoMovieMesh,
  IAutoMovieModel,
  IAutoMovieServiceSegment,
  IAutoMovieStageSetPiece,
  IAutoMovieSubjectContribution,
  IAutoMovieVector2,
} from "@automovie/interface";

import { missGeometry } from "../geometry-result/missGeometry";
import type { ISweepMeshRing } from "../mesh-sweep/ISweepMeshRing";
import { emitSweepMesh } from "../mesh-sweep/emitSweepMesh";
import { roundSegments } from "../model-form/roundSegments";
import { canonicalRegion } from "../planar-region/canonicalRegion";
import { trianglesOf } from "../planar-region/trianglesOf";
import { validateWetZones } from "../service-drainage/validateWetZones";
import type { IServiceRing } from "../service-geometry/IServiceRing";
import { serviceRings } from "../service-geometry/serviceRings";
import { validateServiceNetwork } from "../service-network/validateServiceNetwork";
import { section } from "./section";

/** Draw the runs of a service network, with what is wrong in it beside them. */
export function lowerServiceNetwork(
  props: IAutoMovieLowerServiceNetwork.IProps,
): IAutoMovieLowerServiceNetwork.IResult {
  const { network, environment }: typeof props = props;
  const errors: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const warnings: (IAutoMovieConstraintError | IAutoMovieGeometryError)[] = [];
  const sides: number | undefined = countSides();
  for (
    const check of
    [
      validateServiceNetwork({ network, environment }),
      validateWetZones({ network, environment }),
    ]
  ) {
    if (!check.success) errors.push(...check.errors);
    warnings.push(...check.warnings ?? []);
  }

  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  for (const [index, segment] of network.segments.entries()) {
    const mesh: IAutoMovieMesh | null = draw(segment, index);
    if (mesh === null) continue;
    const id: string = `${network.id}/${segment.id}`;
    models.push({
      id,
      name: `service run ${segment.id}`,
      origin: "generated",
      skeleton: null,
      body: null,
      asset: null,
      materials: [],
      parts: [
        {
          id: "run",
          name: null,
          geometry: { type: "mesh", mesh },
          material: null,
          attachedBone: null,
          transform: null,
        },
      ],
    });
    // The swept mesh is already world-space, so the piece states no rotation
    // and no scale at all: an identity written out is a transform a later
    // consumer could compose against, and there is nothing here to compose.
    set.push({ node: id, model: id, position: { x: 0, y: 0, z: 0 } });
  }
  const value: IAutoMovieSubjectContribution = { models, set };
  const advice: Pick<IAutoMovieLowerServiceNetwork.IResult, "warnings"> =
    warnings.length === 0 ? {} : { warnings };
  return errors.length === 0
    ? { success: true, value, ...advice }
    : { success: false, value, errors, ...advice };

  /** The stated sides of a round run, or `undefined` where each takes its own count. */
  function countSides(): number | undefined {
    const stated: number | undefined = props.sides;
    if (stated === undefined) return undefined;
    // A smooth wall has one seam vertex per ring. Two caps need one
    // vertex per side each. Both position and index lists are JS arrays.
    const fits: boolean = network.segments.every(({ route }) =>
      3 * (route.length * (stated + 1) + 2 * stated) <= 0xffff_ffff &&
      6 * (route.length * stated - 2) <= 0xffff_ffff);
    if (stated >= 3 && Math.floor(stated) === stated && fits) return stated;
    errors.push({
      domain: "constraint",
      kind: "range",
      severity: "error",
      path: "$input.sides",
      value: stated,
      expected: "A whole number of at least 3 sides whose mesh fits the array index range",
      reason: `A round run cannot be drawn with ${stated} sides. Each is drawn with as many as its radius needs.`,
      fix: "Set sides to a whole number of at least 3, or leave it out.",
    });
    return undefined;
  }

  /** The mesh of one run, `null` where it has no length or no section. The network check has told why. */
  function draw(
    segment: IAutoMovieServiceSegment,
    index: number,
  ): IAutoMovieMesh | null {
    const round: boolean = "radius" in segment;
    if ("radius" in segment && segment.radius <= 0) return null;
    const outline: readonly IAutoMovieVector2[] = "radius" in segment
      ? section(segment.radius, sides ?? roundSegments(segment.radius, 360))
      : segment.profile.outline;
    const region = canonicalRegion(outline, [], "service profile");
    if (!region.success) return null;
    const plan = region.value;
    const rings: IServiceRing[] = serviceRings(segment.route, plan.points, "radius" in segment ? undefined : segment.profile.up, (
      at,
    ) => {
      const { x, y, z } = segment.route[at]!;
      errors.push(missGeometry("mesh",
        `Run "${segment.id}" doubles back at point ${at} more sharply than its section can turn. It is drawn with a square end there.`, {
          path: `$input.segments[${index}].route[${at}]`, value: [x, y, z],
          expected: "Stretches longer than the corner between them", fix: "Move the point, or put a fitting there.",
        }));
    });
    if (rings.length === 0) return null;
    const drawn: ISweepMeshRing[] = rings.map(({ frame, along, points }) =>
      ({ frame, along, winding: [1], plan, points: [...points] }));
    const triangles: number[] | null = trianglesOf(plan.points, plan.rings);
    if (!triangles)
      errors.push(missGeometry("mesh", `The profile of run "${segment.id}" crosses itself. The run is drawn with open ends.`, {
        path: `$input.segments[${index}].profile`, value: outline.map(({ x, y }) => [x, y]),
        expected: "An outline whose sides do not cross", fix: "Move the corners so that no two sides cross.",
      }));
    return emitSweepMesh(drawn, round ? "smooth" : "flat", triangles
      ? [
          { outward: -1, ring: drawn[0]!, triangles },
          { outward: 1, ring: drawn.at(-1)!, triangles },
        ]
      : []);
  }
}
