import {
  type IAutoMovieLowerServiceNetwork,
  type IAutoMovieSubjectContribution,
  IAutoMovieModel,
  IAutoMovieStageSetPiece,
  IAutoMovieVector3,
  type IAutoMovieProfilePoint,
  IAutoMovieServiceNetwork,
  IAutoMovieValidation,
  IAutoMovieConstraintViolation,
} from "@automovie/interface";
import { AutoMovieEngineSweep } from "../../geometry/AutoMovieEngineSweep";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import { validateServiceNetwork } from "../service-network/validateServiceNetwork";
import { validateWetZones } from "../service-drainage/validateWetZones";

/** Lower admitted service runs to their staged geometries. */
export function lowerServiceNetwork(
  props: IAutoMovieLowerServiceNetwork.IProps,
): IAutoMovieSubjectContribution {
  const { network, environment }: typeof props = props;
  const sides: number = props.sides ?? DEFAULT_SIDES;
  if (
    sides < 3 ||
    sides > Number.MAX_SAFE_INTEGER ||
    Math.floor(sides) !== sides
  )
    throw new Error(
      `a swept service run needs at least 3 sides, but ${sides} was requested`,
    );
  refuse(network, validateServiceNetwork({ network, environment }));
  refuse(network, validateWetZones({ network, environment }));

  const models: IAutoMovieModel[] = [];
  const set: IAutoMovieStageSetPiece[] = [];
  for (const segment of network.segments) {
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
          geometry: {
            type: "mesh",
            mesh: AutoMovieEngineSweep.meshSweep({
              sweep: {
                spine: {
                  points: segment.route,
                  normal: across(segment.route),
                },
                stations: [
                  {
                    at: 0,
                    section: {
                      type: "polygon",
                      points: section(segment.radius, sides),
                    },
                  },
                ],
                correspondence: "parameter",
              },
              shading: "smooth",
            }),
          },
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
  return { models, set };
}

/**
 * Default number of sides a swept run is drawn with.
 */
const DEFAULT_SIDES: number = 8;

/**
 * A direction across a route's first leg for the section plane's first axis:
 * the leg crossed with `+Y`, or with `+X` when the leg is nearly vertical.
 */
function across(route: readonly IAutoMovieVector3[]): IAutoMovieVector3 {
  const leg: IAutoMovieVector3 = AutoMovieEngineVector3.normalize(
    AutoMovieEngineVector3.subtract(route[1]!, route[0]!),
  );
  return AutoMovieEngineVector3.cross(
    Math.abs(leg.y) < 0.9
      ? AutoMovieEngineVector3.create(0, 1, 0)
      : AutoMovieEngineVector3.create(1, 0, 0),
    leg,
  );
}

/**
 * A regular section of the given radius, in the sweep's own profile plane.
 */
function section(radius: number, sides: number): IAutoMovieProfilePoint[] {
  return Array.from(
    { length: sides },
    (_unused: unknown, index: number): { x: number; y: number } => {
      const angle: number = (2 * Math.PI * index) / sides;
      return { x: radius * Math.cos(angle), y: radius * Math.sin(angle) };
    },
  );
}

function refuse(
  network: IAutoMovieServiceNetwork,
  validation: IAutoMovieValidation,
): void {
  if (validation.success === true) return;
  const first: IAutoMovieConstraintViolation = validation.violations[0]!;
  throw new Error(
    `service network "${network.id}" is invalid at ${first.path}: ${first.expected}`,
  );
}
