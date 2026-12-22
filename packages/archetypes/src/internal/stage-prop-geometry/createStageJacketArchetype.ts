import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { STAGE_JACKET_WALL } from "./STAGE_JACKET_WALL";

/** How far a pocket's mouth opens for a flat hand, metres. Authored. */
const POCKET_MOUTH = 0.04;

/**
 * A jacket of flat panels: a back, two sides and two fronts that leave the
 * middle open, hung below two square sleeves. A zipper stands in the opening and
 * a round handle at each collar edge.
 */
export function createStageJacketArchetype(
  params: AutoMovieArchetypeStageJacket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageJacket.Affordance,
  AutoMovieArchetypeStageJacket.Dimension
> {
  const { width, depth, length, sleeveWidth, sleeveLength, zipTravel } =
    params;
  const measure = {
    required: true, minimum: 0, maximum: null, unit: "m", open: "minimum",
    source: "Measure the rigid stage jacket in metres.",
  } as const;
  const wall: number = STAGE_JACKET_WALL;
  const cloth: string = "#437b89";
  const seam: string = "#30616e";
  const panel: number = length - sleeveLength;
  // The back hangs 11 cm farther out than the fronts.
  const front: number = 0.5 * depth + wall;
  const back: number = front + 0.11;
  const zip: number = -sleeveLength - 0.046 - zipTravel;
  const shoulder: number = -sleeveLength;
  const frontWidth: number = 0.42 * width;
  const sideDepth: number = front + back;
  const sleeveDepth: number = sleeveWidth + 2 * wall;
  const sleeveZ: number = 0;
  // The inner sleeve wall sits on the side seam, clear of the exit.
  const sleeveX = 0.5 * (width + sleeveWidth) + wall;
  const sides = [
    { side: "left", center: sleeveX, x: 0.5 * width, outer: "max", inner: "min" },
    { side: "right", center: -sleeveX, x: -0.5 * width, outer: "min", inner: "max" },
  ] as const;
  const collars = [
    {
      id: "hold",
      stripe: "hold-stripe",
      sign: 1,
      from: {
        part: null,
        offset: { x: -0.035, y: shoulder, z: front + wall / 2 + 0.018 },
      },
      to: {
        part: null,
        offset: { x: 0.035, y: shoulder, z: front + wall / 2 + 0.018 },
      },
    },
    {
      id: "backCollar",
      stripe: "back-collar-stripe",
      sign: -1,
      from: {
        part: "back",
        align: { y: "max" as const },
        offset: { x: -0.035, z: -wall / 2 - 0.018 },
      },
      to: {
        part: "back",
        align: { y: "max" as const },
        offset: { x: 0.035, z: -wall / 2 - 0.018 },
      },
    },
  ] as const;

  return {
    type: "model", location: params.location, id: params.id ?? "stageJacket",
    name: "short-sleeve stage jacket",
    draw: {
      family: "stageJacket", seed, fixed: { ...params },
      units: {
        width: "m", depth: "m", length: "m", sleeveWidth: "m",
        sleeveLength: "m", zipTravel: "m", mass: "kg",
      },
      limits: {
        width: measure, depth: measure, length: measure,
        sleeveWidth: measure, sleeveLength: measure, zipTravel: measure,
        mass: { ...measure, unit: "kg", source: "Weigh the assembled jacket." },
      },
      constraints: [
        { terms: { length: 1, sleeveLength: -1, zipTravel: -1 }, minimum: 0.056,
          reason: "Leave 36 mm for the collar and 10 mm beyond each zipper stop." },
        { terms: { depth: 1, sleeveWidth: -1 }, minimum: 0,
          reason: "The sleeve walls sit on the side seam." },
      ],
    },
    parts: [
      {
        id: "back",
        color: cloth,
        shape: { type: "box", width, height: panel, depth: wall },
      },
      ...sides.flatMap(({ side }): IAutoMovieModelElement[] => [
        {
          id: `${side}-front`,
          color: cloth,
          shape: {
            type: "box",
            width: frontWidth,
            height: panel,
            depth: wall,
          },
        },
        {
          id: `${side}-side`,
          color: seam,
          shape: {
            type: "box",
            width: wall,
            height: panel,
            depth: sideDepth,
          },
        },
        ...["inner", "outer"].map(
          (edge): IAutoMovieModelElement => ({
            id: `${side}-sleeve-${edge}`,
            color: seam,
            shape: {
              type: "box",
              width: wall,
              height: sleeveLength,
              depth: sleeveDepth,
            },
          }),
        ),
        ...["back", "front"].map(
          (edge): IAutoMovieModelElement => ({
            id: `${side}-sleeve-${edge}`,
            color: cloth,
            shape: {
              type: "box",
              width: sleeveWidth,
              height: sleeveLength,
              depth: wall,
            },
          }),
        ),
      ]),
      {
        id: "collar-band",
        color: seam,
        shape: { type: "box", width: width - 2 * frontWidth, height: 0.036, depth: wall },
      },
      {
        id: "closurePath",
        color: "#b6c2b7",
        shape: {
          type: "box",
          width: width - 2 * frontWidth,
          height: (zipTravel + 0.02),
          depth: wall,
        },
      },
      {
        id: "zipPull",
        color: "#f2b644",
        shape: { type: "box", width: 0.027, height: 0.021, depth: 1.8 * wall },
      },
      ...collars.map(
        ({ stripe, from, to }): IAutoMovieModelElement => ({
          id: stripe,
          color: "#e4a344",
          shape: {
            type: "strut",
            radius: 0.018,
            from,
            to,
          },
        }),
      ),
    ],
    connections: [
      ...sides.flatMap(
        ({ side, x, center, outer, inner }): IAutoMovieModelConnection[] => [
          {
            parent: {
              part: null,
              offset: { x, y: shoulder, z: front },
            },
            child: { part: `${side}-front`, align: { x: outer, y: "max" } },
          },
          {
            parent: {
              part: `${side}-front`,
              align: { x: outer, y: "max" },
            },
            child: {
              part: `${side}-side`,
              align: { x: inner, y: "max", z: "max" },
            },
          },
          {
            parent: {
              part: null,
              offset: { x: center, z: sleeveZ + 0.5 * sleeveWidth },
            },
            child: {
              part: `${side}-sleeve-front`,
              align: { z: "min", y: "max" },
            },
          },
          {
            parent: {
              part: `${side}-sleeve-front`,
              align: { x: "min", y: "max", z: "max" },
            },
            child: {
              part: `${side}-sleeve-inner`,
              align: { x: "max", y: "max", z: "max" },
            },
          },
          {
            parent: {
              part: `${side}-sleeve-front`,
              align: { x: "max", y: "max", z: "max" },
            },
            child: {
              part: `${side}-sleeve-outer`,
              align: { x: "min", y: "max", z: "max" },
            },
          },
          {
            parent: {
              part: `${side}-sleeve-inner`,
              align: { x: "max", y: "max", z: "min" },
            },
            child: {
              part: `${side}-sleeve-back`,
              align: { x: "min", y: "max", z: "min" },
            },
          },
        ],
      ),
      {
        parent: {
          part: "left-side",
          align: { x: "min", y: "max", z: "min" },
        },
        child: { part: "back", align: { x: "max", y: "max" } },
      },
      {
        parent: { part: null, offset: { y: shoulder, z: front } },
        child: { part: "collar-band", align: { y: "max" } },
      },
      {
        parent: {
          part: "left-front",
          align: { x: "max", y: "max", z: "min" },
          offset: { x: -0.5 * width, y: zip - 0.01 - shoulder },
        },
        child: { part: "closurePath", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "closurePath",
          align: { y: "min" },
          offset: { y: 0.01, z: wall },
        },
        child: { part: "zipPull" },
      },
    ],
    joints: [
      {
        id: "zip",
        kind: "slider",
        at: {
          part: "zipPull",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: zipTravel,
        carries: ["zipPull"],
        rides: null,
      },
    ],
    sites: [
      ...sides.flatMap(
        ({
          side,
          center,
        }): IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>[] => [
          {
            id: `${side}SleeveOpening`,
            kind: "aperture",
            at: {
              part: `${side}-sleeve-front`,
              align: { y: "max", z: "min" },
              facing: { out: { x: 0, y: 0, z: -1 }, along: { x: -1, y: 0, z: 0 } },
            },
            width: sleeveWidth,
            height: sleeveWidth,
          },
          {
            id: `${side}SleeveExit`,
            kind: "socket",
            at: {
              part: null,
              offset: { x: center, y: shoulder, z: sleeveZ },
            },
          },
        ],
      ),
      ...collars.map(
        ({
          id,
          stripe,
          sign,
        }): IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance> => ({
          id,
          kind: "handle",
          symmetry: "round",
          at: {
            part: stripe,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: sign } },
          },
          grip: "power",
          aperture: 0.036,
          length: 0.07,
        }),
      ),
      ...sides.flatMap(
        ({
          side,
          inner,
        }): IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>[] => {
          const out = { x: 0, y: 0, z: 1 };
          const along = { x: 0, y: 1, z: 0 };
          const suffix = side === "left" ? "Left" : "Right";
          return [
            {
              id: `lapel${suffix}`,
              kind: "handle",
              symmetry: "none",
              at: {
                part: `${side}-front`,
                align: { x: inner, y: "max", z: "max" },
                offset: { y: -0.25 * panel },
                facing: { out, along },
              },
              grip: "precision",
              aperture: wall,
            },
            {
              id: `frontEdge${suffix}`,
              kind: "handle",
              symmetry: "none",
              at: {
                part: `${side}-front`,
                align: { x: inner, z: "max" },
                offset: { y: -0.25 * panel },
                facing: { out, along },
              },
              grip: "precision",
              aperture: wall,
            },
            {
              id: `pocket${suffix}`,
              kind: "aperture",
              at: {
                part: `${side}-front`,
                align: { z: "max" },
                offset: {
                  x: (side === "left" ? 0.15 : -0.15) * frontWidth,
                  y: -0.25 * panel,
                },
                facing: { out, along: { x: 1, y: 0, z: 0 } },
              },
              width: 0.5 * frontWidth,
              height: POCKET_MOUTH,
            },
          ];
        },
      ),
      { id: "wear", kind: "socket", at: { part: null } },
    ],
    physics: { mass: { dimension: "mass" }, material: "composite", acoustic: "soft" },
  };
}
