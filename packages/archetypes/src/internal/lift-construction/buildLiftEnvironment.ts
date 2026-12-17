import { AutoMovieCoreQuaternion, AutoMovieCoreTransform } from "@automovie/core";
import type {
  IAutoMovieArchetypeError,
  IAutoMovieBuiltElement,
  IAutoMovieBuiltSpace,
  IAutoMovieBuiltSurface,
  IAutoMovieModelDeclaration,
  IAutoMoviePlanarPoint,
  IAutoMovieResult,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieArchetype } from "../../core/AutoMovieArchetype";
import { ELEVATOR_LEAF } from "../passenger-conveyance/ELEVATOR_LEAF";
import { ELEVATOR_WALL } from "../passenger-conveyance/ELEVATOR_WALL";
import { declareElevatorCab } from "../passenger-conveyance/declareElevatorCab";
import { declareElevatorCall } from "../passenger-conveyance/declareElevatorCall";
import { declareBoxes } from "../vehicle-structures/declareBoxes";
import type { IBuildLiftEnvironmentProps } from "./IBuildLiftEnvironmentProps";
import type { IBuildLiftEnvironmentResult } from "./IBuildLiftEnvironmentResult";
import { declareLiftShaft } from "./declareLiftShaft";
import { liftLandingSpace } from "./liftLandingSpace";

type Model = AutoMovieArchetype<string, string, null>;

const ROOT: string = "shaft";

/** The two leaves by the side they open to. */
const LEAVES = [
  ["leftDoor", 1, "min"],
  ["rightDoor", -1, "max"],
] as const;

/**
 * A lift's models and its building record: the shaft, the cab with its leaves,
 * and at every stop a landing, a call plate, two landing leaves and a room. The
 * connector holds the cab's travel and each opening its leaves'.
 */
export function buildLiftEnvironment({
  context,
  dimensions,
  car: d,
  gap,
  landingDepth,
  stops,
  rest,
}: IBuildLiftEnvironmentProps): IAutoMovieResult<
  IBuildLiftEnvironmentResult,
  IAutoMovieArchetypeError,
  null
> {
  const half: number = d.door / 2;
  const minimum: number = stops[0]!.height;
  const maximum: number = stops[stops.length - 1]!.height;
  const rise: number = maximum - minimum;
  const width: number =
    2 *
    (Math.max(d.width / 2 + ELEVATOR_WALL, d.door) + gap + ELEVATOR_WALL);
  const front: number = gap + ELEVATOR_LEAF + ELEVATOR_WALL;
  const bottom: number = minimum - ELEVATOR_WALL;
  const top: number = maximum + d.height + 2 * ELEVATOR_WALL;

  const errors: IAutoMovieArchetypeError[] = [];
  const models: Model[] = [];
  const staged: Model[] = [];
  const elements: IAutoMovieBuiltElement[] = [
    {
      id: ROOT,
      kind: "shaft",
      parent: null,
      transform: context.frame,
      space: ROOT,
      model: null,
    },
  ];
  const spaces: IAutoMovieBuiltSpace[] = [
    { id: ROOT, kind: "shaft", parent: null, cells: [] },
  ];
  const surfaces: IAutoMovieBuiltSurface[] = [];
  const anchors: Record<string, IAutoMovieTransform> = {};

  function placed(at: Partial<IAutoMovieVector3>): IAutoMovieTransform {
    return AutoMovieCoreTransform.compose(context.frame, upright(at));
  }
  function upright(
    at: Partial<IAutoMovieVector3> | undefined,
  ): IAutoMovieTransform {
    return AutoMovieCoreTransform.of(
      { x: 0, y: 0, z: 0, ...at },
      AutoMovieCoreQuaternion.identity(),
    );
  }
  function add(
    element: Pick<IAutoMovieBuiltElement, "id" | "kind"> & {
      parent?: string;
      space?: string;
      at?: Partial<IAutoMovieVector3>;
    },
    declaration?: Pick<
      IAutoMovieModelDeclaration,
      "parts" | "connections" | "joints" | "sites"
    >,
  ): Model | null {
    const { id, kind, parent = ROOT, space = ROOT, at } = element;
    elements.push({
      id,
      kind,
      parent,
      space,
      transform: upright(at),
      model: declaration === undefined ? null : `${context.id}/${id}`,
    });
    if (declaration === undefined) return null;
    const model = AutoMovieArchetype.compile<string, string, null>({
      id: `${context.id}/${id}`,
      name: kind,
      dimensions,
      ...declaration,
      physics: null,
    });
    if (model.success) models.push(model.value);
    else errors.push(...model.errors);
    return model.value;
  }
  function stage(model: Model | null): void {
    if (model !== null) staged.push(model);
  }
  /** A doorway's outline in the front wall, its sill at a height. */
  function doorway(sill: number): IAutoMoviePlanarPoint[] {
    return [
      { x: -half, y: sill },
      { x: half, y: sill },
      { x: half, y: sill + d.doorHeight },
      { x: -half, y: sill + d.doorHeight },
    ];
  }
  const leaf = {
    size: [half, d.doorHeight, ELEVATOR_LEAF],
    color: "#c3c8cd",
  } as const;

  add(
    { id: "walls", kind: "shaft-walls" },
    declareLiftShaft({
      width,
      bottom,
      top,
      front,
      back: -d.depth - 2 * ELEVATOR_WALL - gap,
      doorways: stops.map(({ height }) => doorway(height)),
    }),
  );
  const cab = declareElevatorCab(d);
  stage(
    add(
      { id: "cab", kind: "cab", at: { y: minimum } },
      {
        ...declareBoxes(cab.rows),
        sites: [
          ...cab.sites,
          {
            id: "sill",
            kind: "surface",
            at: { part: "floor", align: { y: "max" } },
            width: d.door,
            depth: d.depth,
          },
        ],
      },
    ),
  );
  for (const [id, sign, inner] of LEAVES)
    add(
      {
        id: `cab/${id}`,
        kind: "cab-door",
        parent: "cab",
        at: { x: rest.doors === "open" ? sign * half : 0 },
      },
      declareBoxes([
        {
          id: `${id}-leaf`,
          on: { part: null },
          by: { x: inner, y: "min", z: "min" },
          ...leaf,
        },
      ]),
    );

  for (const { id, height } of stops) {
    const space: string = `stops/${id}`;
    const floor = {
      kind: "surface",
      at: { part: "slab", align: { y: "max" } },
      depth: landingDepth,
    } as const;
    stage(
      add(
        {
          id: `${space}/landing`,
          kind: "landing-floor",
          space,
          at: { y: height, z: gap },
        },
        {
          ...declareBoxes([
            {
              id: "slab",
              size: [width, ELEVATOR_WALL, landingDepth],
              on: { part: null },
              by: { y: "max", z: "min" },
              color: "#5d6166",
            },
          ]),
          sites: [
            { id: "floor", ...floor, width },
            { id: "sill", ...floor, width: d.door },
          ],
        },
      ),
    );
    // Midway across the car's +X return: no source places it.
    const call = declareElevatorCall({
      part: null,
      offset: { x: (d.width + d.door) / 4, y: d.callHeight, z: front },
    });
    const plate: Model | null = add(
      { id: `${space}/call`, kind: "call-button", space, at: { y: height } },
      { ...declareBoxes([call.row]), joints: [call.joint] },
    );
    stage(plate);
    add({
      id: `${space}/doors`,
      kind: "landing-doors",
      space,
      at: { y: height, z: gap },
    });
    // A leaf's element stands at its least corner, where its panel starts.
    for (const [leafId, sign] of LEAVES)
      add(
        {
          id: `${space}/doors/${leafId}`,
          kind: "landing-door",
          parent: `${space}/doors`,
          space,
          at: { x: sign > 0 ? 0 : -half },
        },
        declareBoxes([
          {
            id: `${leafId}-leaf`,
            on: { part: null },
            by: { x: "min", y: "min", z: "min" },
            ...leaf,
          },
        ]),
      );
    const sill: IAutoMovieTransform = placed({ y: height });
    const landing = liftLandingSpace(
      space,
      context.id,
      ROOT,
      sill,
      width,
      d.doorHeight,
      gap,
      landingDepth,
    );
    spaces.push(landing.space);
    surfaces.push(landing.support);
    anchors[id] = sill;
    anchors[`${id}/approach`] = placed({ y: height, z: gap + landingDepth });
    if (plate !== null) anchors[`${id}/call`] = plate.placed("call", sill);
  }
  if (errors.length !== 0) return { success: false, value: null, errors };
  return {
    success: true,
    value: {
      anchors,
      props: staged.map((model) => ({
        node: model.id,
        model,
        articulation: null,
      })),
      environment: {
        id: context.id,
        version: 1,
        units: "meter",
        buildings: [{ id: "lift", element: ROOT, space: ROOT }],
        models,
        modelReferences: [],
        elements,
        spaces,
        boundaries: [
          {
            id: "front",
            kind: "wall",
            spaces: [ROOT],
            elements: ["walls"],
            face: {
              origin: placed({ y: bottom, z: front - ELEVATOR_WALL / 2 })
                .translation,
              rotation: context.frame.rotation,
              outline: [
                { x: -width / 2, y: 0 },
                { x: width / 2, y: 0 },
                { x: width / 2, y: top - bottom },
                { x: -width / 2, y: top - bottom },
              ],
              thickness: ELEVATOR_WALL,
            },
          },
        ],
        openings: stops.map(({ id, height }) => ({
          id: `stops/${id}/opening`,
          kind: "lift-door",
          boundary: "front",
          fill: `stops/${id}/doors`,
          profile: { outline: doorway(height - bottom) },
          operation: {
            panels: LEAVES.map(([leafId, sign]) => ({
              id: leafId,
              element: `stops/${id}/doors/${leafId}`,
              width: half,
              height: d.doorHeight,
              motion: {
                kind: "prismatic",
                axis: { x: sign, y: 0, z: 0 },
                min: 0,
                max: half,
              },
            })),
            states: (
              [
                ["closed", 0],
                ["open", half],
              ] as const
            ).map(([state, value]) => ({
              id: state,
              panels: LEAVES.map(([panel]) => ({ panel, value })),
            })),
            state: rest.stop === id ? rest.doors : "closed",
            hardware: [],
          },
        })),
        connectors: [
          {
            id: "travel",
            kind: "lift",
            from: `stops/${stops[0]!.id}`,
            to: `stops/${stops[stops.length - 1]!.id}`,
            bidirectional: true,
            route: [minimum, maximum].map((y) => placed({ y }).translation),
            width: d.door,
            clearHeight: d.doorHeight,
            elements: ["cab"],
            landings: stops.slice(1, -1).map(({ id, height }) => ({
              space: `stops/${id}`,
              at: (height - minimum) / rise,
            })),
            operation: {
              carriages: [
                {
                  id: "cab",
                  element: "cab",
                  motion: {
                    kind: "prismatic",
                    axis: { x: 0, y: 1, z: 0 },
                    min: 0,
                    max: rise,
                  },
                },
              ],
              states: stops.map(({ id, height }) => ({
                id,
                drive: "still",
                carriages: [
                  {
                    carriage: "cab",
                    value: height - minimum,
                    serves: `stops/${id}`,
                  },
                ],
              })),
              state: rest.stop,
            },
          },
        ],
        surfaces,
        walkable: surfaces.map(({ surface }) => surface.id),
      },
    },
  };
}
