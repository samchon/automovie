import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { STAGE_JACKET_WALL } from "./STAGE_JACKET_WALL";

type Dimension = AutoMovieArchetypeStageJacket.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;

/** How far a pocket's mouth opens for a flat hand, metres. Authored. */
const POCKET_MOUTH = 0.04;

/** Height of the collar band across the opening, metres. Authored. */
const COLLAR = 0.036;

/** Length of the zipper's track beyond each end of its travel, metres. Authored. */
const STOP = 0.01;

/**
 * How far from the back's middle each shoulder is pinched, a share of the
 * jacket's width. Authored.
 */
const SHOULDER_SEAM = 0.4;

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
  const width = quantity("width");
  const depth = quantity("depth");
  const length = quantity("length");
  const sleeveWidth = quantity("sleeveWidth");
  const sleeveLength = quantity("sleeveLength");
  const zipTravel = quantity("zipTravel");
  const measure = {
    required: true, minimum: 0, maximum: null, unit: "m", open: "minimum",
    source: "Measure the rigid stage jacket in metres.",
  } as const;
  const track: Amount = sum(zipTravel, 2 * STOP);
  const wall: number = STAGE_JACKET_WALL;
  const cloth: string = "#437b89";
  const seam: string = "#30616e";
  const panel: Amount = difference(length, sleeveLength);
  const front: Amount = sum(scaled(0.5, depth), wall);
  // The back hangs 11 cm farther out than the fronts.
  const sideDepth: Amount = sum(scaled(2, front), 0.11);
  const shoulder: Amount = scaled(-1, sleeveLength);
  const frontWidth: Amount = scaled(0.42, width);
  const opening: Amount = difference(width, scaled(2, frontWidth));
  const sleeveDepth: Amount = sum(sleeveWidth, 2 * wall);
  const collarZ: Amount = sum(front, wall / 2 + 0.018);
  // The inner sleeve wall sits on the side seam, clear of the exit.
  const sleeveX: Amount = sum(scaled(0.5, sum(width, sleeveWidth)), wall);
  const sides = [
    { side: "left", sign: 1, center: sleeveX, x: scaled(0.5, width), outer: "max", inner: "min" },
    { side: "right", sign: -1, center: scaled(-1, sleeveX), x: scaled(-0.5, width), outer: "min", inner: "max" },
  ] as const;
  const collars = [
    {
      id: "hold",
      stripe: "hold-stripe",
      sign: 1,
      from: {
        part: null,
        offset: { x: -0.035, y: shoulder, z: collarZ },
      },
      to: {
        part: null,
        offset: { x: 0.035, y: shoulder, z: collarZ },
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
        { terms: { length: 1, sleeveLength: -1, zipTravel: -1 }, minimum: COLLAR + 2 * STOP,
          reason: "Leave the collar and the track beyond each zipper stop." },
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
      ...sides.flatMap(({ side }): Node<IAutoMovieModelElement>[] => [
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
          (edge): Node<IAutoMovieModelElement> => ({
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
          (edge): Node<IAutoMovieModelElement> => ({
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
        shape: { type: "box", width: opening, height: COLLAR, depth: wall },
      },
      {
        id: "closurePath",
        color: "#b6c2b7",
        shape: {
          type: "box",
          width: opening,
          height: track,
          depth: wall,
        },
      },
      {
        id: "zipPull",
        color: "#f2b644",
        shape: { type: "box", width: 0.027, height: 0.021, depth: 1.8 * wall },
      },
      ...collars.map(
        ({ stripe, from, to }): Node<IAutoMovieModelElement> => ({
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
        ({ side, x, center, outer, inner }): Node<IAutoMovieModelConnection>[] => [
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
              offset: { x: center, z: scaled(0.5, sleeveWidth) },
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
          offset: { x: scaled(-0.5, width), y: scaled(-1, sum(COLLAR, track)) },
        },
        child: { part: "closurePath", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "closurePath",
          align: { y: "min" },
          offset: { y: STOP, z: wall },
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
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>>[] => [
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
              offset: { x: center, y: shoulder },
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
          sign,
          inner,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>>[] => {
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
                offset: { y: scaled(-0.25, panel) },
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
                offset: { y: scaled(-0.25, panel) },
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
                  x: scaled(0.15 * sign, frontWidth),
                  y: scaled(-0.25, panel),
                },
                facing: { out, along: { x: 1, y: 0, z: 0 } },
              },
              width: scaled(0.5, frontWidth),
              height: POCKET_MOUTH,
            },
            {
              id: `shoulderSeam${suffix}`,
              kind: "handle",
              symmetry: "none",
              at: {
                part: "back",
                align: { y: "max", z: "min" },
                offset: { x: scaled(SHOULDER_SEAM * sign, width) },
                facing: { out: { x: 0, y: 0, z: -1 }, along },
              },
              grip: "precision",
              aperture: wall,
            },
          ];
        },
      ),
      { id: "wear", kind: "socket", at: { part: null } },
    ],
    physics: { mass: quantity("mass"), material: "composite", acoustic: "soft" },
  };
}
