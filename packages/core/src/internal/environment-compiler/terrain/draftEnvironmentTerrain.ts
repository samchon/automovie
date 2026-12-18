import type {
  IAutoMovieEnvironmentGroundPoint,
  IAutoMovieEnvironmentPad,
  IAutoMovieEnvironmentPath,
  IAutoMovieEnvironmentPathPoint,
  IAutoMovieEnvironmentTerrain,
  IAutoMovieHeightRule,
  IAutoMoviePlanarPoint,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { yaw } from "../../motion-frame/spatial-frame/yaw";
import { pointInPolygon } from "../../planar-outline/pointInPolygon";
import { of } from "../../rigid-transforms/transform/of";
import { DEG2RAD } from "../../rotation/quaternion/DEG2RAD";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFootprint } from "../IEnvironmentFootprint";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentNeed } from "../IEnvironmentNeed";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import { standEnvironmentUpright } from "../standEnvironmentUpright";
import type { ITerrainArea } from "./ITerrainArea";
import type { ITerrainGround } from "./ITerrainGround";
import type { ITerrainPad } from "./ITerrainPad";
import type { ITerrainPlaced } from "./ITerrainPlaced";
import type { ITerrainPlan } from "./ITerrainPlan";
import type { ITerrainPlanned } from "./ITerrainPlanned";
import type { ITerrainRoute } from "./ITerrainRoute";
import { admitTerrain } from "./admitTerrain";
import { drawTerrain } from "./drawTerrain";
import { gradeTerrain } from "./gradeTerrain";
import { placeTerrainArea } from "./placeTerrainArea";
import { placeTerrainPad } from "./placeTerrainPad";
import { placeTerrainRelief } from "./placeTerrainRelief";
import { placeTerrainRoute } from "./placeTerrainRoute";
import { plantTerrain } from "./plantTerrain";
import { prepareTerrainClearance } from "./prepareTerrainClearance";
import { readTerrainHeight } from "./readTerrainHeight";
import { planTerrainFootprint } from "./planTerrainFootprint";

type Relief = IAutoMovieHeightRule.IGraded["relief"];

/**
 * Draft a parcel of graded ground.
 *
 * Every pad and every path is a result of its own, so another entry may stand on
 * one of them while a third one decides the rest of the ground.
 */
export function draftEnvironmentTerrain(
  content: IAutoMovieEnvironmentTerrain,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  const plan: ITerrainPlan | null = admitTerrain(content, context);
  return plan === null
    ? null
    : {
        anchors: new Map(),
        expand: (scope: IEnvironmentScope): IEnvironmentStep[] =>
          layOut(plan, scope),
      };
}

function layOut(
  plan: ITerrainPlan,
  scope: IEnvironmentScope,
): IEnvironmentStep[] {
  const { content, pads, paths } = plan;
  const { entry, report } = scope;
  const origin: string = own("origin");
  const relief: string = own("relief");
  const ground: string = own("ground");
  const padOf = (id: string): string => own(`pad/${id}`);
  const pathOf = (id: string): string => own(`path/${id}`);

  return [
    {
      id: origin,
      needs: [{ id: anchor(entry), path: "" }],
      run: (read): IAutoMovieTransform | undefined => {
        const frame: IAutoMovieTransform = read(anchor(entry));
        const { x, y, z } = frame.rotation;
        if (x === 0 && y === 0 && z === 0) return frame;
        report({
          kind: "site",
          axis: "frame",
          value: frame.rotation,
          reason: "its frame is turned, and a terrain lies along the world's axes",
          fix: "remove the turn and state the outlines as they lie",
        });
        return undefined;
      },
    },
    {
      id: relief,
      needs: [{ id: origin, path: "relief" }],
      run: (read): Relief =>
        placeTerrainRelief(
          content.relief,
          read<IAutoMovieTransform>(origin).translation,
          scope.seed,
        ),
    },
    ...pads.flatMap(stepPad),
    ...paths.flatMap(stepPath),
    {
      id: ground,
      needs: [
        { id: origin, path: "" },
        { id: relief, path: "relief" },
        ...pads.map(
          ({ source }): IEnvironmentNeed => ({
            id: padOf(source.id),
            path: `pads.${source.id}`,
          }),
        ),
        ...paths.map(
          ({ id }: IAutoMovieEnvironmentPath): IEnvironmentNeed => ({
            id: pathOf(id),
            path: `paths.${id}`,
          }),
        ),
      ],
      run: (read): ITerrainGround | undefined =>
        gradeTerrain(
          plan,
          read(origin),
          read(relief),
          pads.map(({ source }): ITerrainPad => read(padOf(source.id))),
          paths.map(({ id }): ITerrainRoute => read(pathOf(id))),
          report,
        ) ?? undefined,
    },
    ...(content.amenities ?? []).map(stepPoint),
    {
      id: keyEnvironmentResult("form", entry),
      needs: [
        { id: origin, path: "" },
        { id: ground, path: "" },
        ...paths.map(
          ({ id }: IAutoMovieEnvironmentPath): IEnvironmentNeed => ({
            id: pathOf(id),
            path: `paths.${id}`,
          }),
        ),
      ],
      run: (read): IEnvironmentForm | undefined => {
        const frame: IAutoMovieTransform = read(origin);
        const finished: ITerrainGround = read(ground);
        const drawn: IEnvironmentForm | null = drawTerrain(
          scope.name,
          plan,
          frame,
          finished,
          paths.map(({ id }): ITerrainRoute => read(pathOf(id))),
          report,
        );
        const clear = prepareTerrainClearance(finished.kept.flat());
        const planted = plan.plantings.map((planting) =>
          plantTerrain(scope, planting, frame.translation, finished, clear),
        );
        if (drawn === null || planted.includes(null)) return undefined;
        return {
          ...drawn,
          instanceSets: planted.flatMap((one) => one!.instanceSets),
          models: planted.flatMap((one) => one!.models),
        };
      },
    },
  ];

  function own(name: string): string {
    return keyEnvironmentResult("own", `${entry}/${name}`);
  }

  /** A pad, placed by what its area and its height name. */
  function stepPad({
    source,
    area,
  }: ITerrainPlanned<
    IAutoMovieEnvironmentPad,
    ITerrainArea | null
  >): IEnvironmentStep[] {
    const path: string = `pads.${source.id}`;
    const lies: IEnvironmentNeed =
      source.area.type === "entry"
        ? { id: anchor(source.area.entry), path: `${path}.area.entry` }
        : source.area.on === undefined
          ? { id: origin, path: `${path}.area` }
          : { id: anchor(source.area.on), path: `${path}.area.on` };
    const footprint: IEnvironmentNeed | null =
      source.area.type === "entry"
        ? {
            id: keyEnvironmentResult("footprint", source.area.entry),
            path: `${path}.area.entry`,
          }
        : null;
    const level: IEnvironmentNeed | null =
      source.height?.type === "anchor"
        ? { id: anchor(source.height.anchor), path: `${path}.height.anchor` }
        : null;
    return [
      {
        id: padOf(source.id),
        needs: [
          { id: origin, path },
          lies,
          ...(footprint === null ? [] : [footprint]),
          ...(level === null ? [] : [level]),
        ],
        run: (read): ITerrainPad | undefined => {
          const frame: IAutoMovieTransform = read(lies.id);
          if (!standEnvironmentUpright(`${path}.area`, frame, report))
            return undefined;
          const height: number =
            level !== null
              ? read<IAutoMovieTransform>(level.id).translation.y
              : source.height?.type === "local"
                ? read<IAutoMovieTransform>(origin).translation.y +
                  source.height.height
                : frame.translation.y;
          const areas: ITerrainArea[] | null =
            footprint === null
              ? [placeTerrainArea(area!, frame)]
              : planTerrainFootprint(
                  read<IEnvironmentFootprint>(footprint.id),
                  `${path}.area.entry`,
                  report,
                );
          return areas === null
            ? undefined
            : placeTerrainPad(source, areas, height, frame);
        },
      },
      {
        id: anchor(`${entry}/pads/${source.id}`),
        needs: [{ id: padOf(source.id), path }],
        run: (read): IAutoMovieTransform =>
          read<ITerrainPad>(padOf(source.id)).frame,
      },
    ];
  }

  /** A path through its points, and the frames at its two ends. */
  function stepPath(source: IAutoMovieEnvironmentPath): IEnvironmentStep[] {
    const path: string = `paths.${source.id}`;
    const key: string = pathOf(source.id);
    // A point without a height lies on the ground that the pads leave it.
    const lies: boolean = source.points.some(
      (point: IAutoMovieEnvironmentPathPoint): boolean =>
        point.type === "local" && point.height === undefined,
    );
    const end = (
      name: "start" | "end",
      leg: (route: ITerrainRoute) => [point: number, leg: number],
    ): IEnvironmentStep => ({
      id: anchor(`${entry}/paths/${source.id}/${name}`),
      needs: [{ id: key, path }],
      run: (read): IAutoMovieTransform => {
        const route: ITerrainRoute = read(key);
        const [point, along]: [number, number] = leg(route);
        const { x, y }: IAutoMoviePlanarPoint = route.run.directions[along]!;
        return of(route.run.points[point]!, yaw(Math.atan2(x, y)));
      },
    });
    return [
      {
        id: key,
        needs: [
          { id: origin, path },
          { id: relief, path },
          ...source.points.flatMap(
            (point: IAutoMovieEnvironmentPathPoint, i: number) =>
              point.type === "anchor"
                ? [{ id: anchor(point.anchor), path: `${path}.points.${i}` }]
                : [],
          ),
          ...(lies
            ? pads.map(
                ({ source: { id } }): IEnvironmentNeed => ({
                  id: padOf(id),
                  path,
                }),
              )
            : []),
        ],
        run: (read): ITerrainRoute | undefined => {
          const { x, y, z }: IAutoMovieVector3 =
            read<IAutoMovieTransform>(origin).translation;
          const heightAt: (point: IAutoMoviePlanarPoint) => number =
            readTerrainHeight(
              read(relief),
              lies
                ? pads.map(({ source: { id } }): ITerrainPad => read(padOf(id)))
                : [],
            );
          const points: IAutoMovieVector3[] = source.points.map(
            (point: IAutoMovieEnvironmentPathPoint): IAutoMovieVector3 => {
              if (point.type === "anchor")
                return read<IAutoMovieTransform>(anchor(point.anchor))
                  .translation;
              const at: IAutoMoviePlanarPoint = {
                x: x + point.x,
                y: z + point.z,
              };
              return {
                x: at.x,
                y: point.height === undefined ? heightAt(at) : y + point.height,
                z: at.y,
              };
            },
          );
          return placeTerrainRoute(source, points, report) ?? undefined;
        },
      },
      end("start", (): [number, number] => [0, 0]),
      end("end", ({ run }: ITerrainRoute): [number, number] => [
        run.points.length - 1,
        run.directions.length - 1,
      ]),
    ];
  }

  /** A named point of the finished ground. */
  function stepPoint({
    id,
    at,
    heading,
  }: IAutoMovieEnvironmentGroundPoint): IEnvironmentStep {
    const path: string = `amenities.${id}`;
    return {
      id: anchor(`${entry}/amenities/${id}`),
      needs: [
        { id: origin, path },
        { id: ground, path },
      ],
      run: (read): IAutoMovieTransform | undefined => {
        const { x, z }: IAutoMovieVector3 =
          read<IAutoMovieTransform>(origin).translation;
        const finished: ITerrainGround = read(ground);
        const place: IAutoMoviePlanarPoint = { x: x + at.x, y: z + at.z };
        const cut: ITerrainPlaced | undefined = finished.cuts.find(
          ({ area }: ITerrainPlaced): boolean =>
            area.pieces.some(
              (piece: readonly IAutoMoviePlanarPoint[]): boolean =>
                pointInPolygon(place, piece),
            ),
        );
        const inside: boolean =
          at.x >= 0 &&
          at.x <= content.width &&
          at.z >= 0 &&
          at.z <= content.depth;
        if (cut !== undefined || !inside) {
          report({
            kind: "site",
            axis: `${path}.at`,
            value: at,
            reason:
              cut === undefined
                ? `${path} lies outside the parcel`
                : `${path} lies on ${cut.path}, where no ground is`,
            fix: "move it onto the ground",
          });
          return undefined;
        }
        return of(
          {
            x: place.x,
            y: finished.ground.at(place.x, place.y).value,
            z: place.y,
          },
          yaw((heading ?? 0) * DEG2RAD),
        );
      },
    };
  }
}

function anchor(id: string): string {
  return keyEnvironmentResult("anchor", id);
}
