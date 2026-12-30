import type {
  IAutoMovieModelConnection,
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
  IAutoMovieModelSite,
} from "@automovie/interface";

import type { AutoMovieArchetypeStageJacket } from "../../models/props/equipment/AutoMovieArchetypeStageJacket";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { withReference } from "../authored-measures/withReference";
import { touching } from "../contact-surfaces/touching";
import { sheetOf } from "../yielding-parts/sheetOf";
import { STAGE_JACKET_COLORS } from "./STAGE_JACKET_COLORS";
import { STAGE_JACKET_LAWS } from "./STAGE_JACKET_LAWS";
import { STAGE_JACKET_REFERENCE } from "./STAGE_JACKET_REFERENCE";
import { STAGE_JACKET_UNITS } from "./STAGE_JACKET_UNITS";

/**
 * A jacket of flat panels: a back, two sides and two fronts that leave the
 * middle open, hung below two square sleeves. A zipper stands in the opening and
 * a round handle at each collar edge. Each front is cut for a pocket whose bag
 * hangs behind it.
 *
 * Where the cloth was measured, the fronts hang limp from the shoulder with their
 * pockets, and the panels of each sleeve from its opening.
 */
export function createStageJacketArchetype(
  params: AutoMovieArchetypeStageJacket.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeStageJacket.Affordance,
  AutoMovieArchetypeStageJacket.Dimension
> {
  const { colors, location, id, sheet, ...fixed } = params;
  const { cloth, seam, zipper, pull, collar } = {
    ...STAGE_JACKET_COLORS,
    ...colors,
  };
  const width = quantity<Dimension>("width");
  const depth = quantity<Dimension>("depth");
  const length = quantity<Dimension>("length");
  const sleeveWidth = quantity<Dimension>("sleeveWidth");
  const sleeveLength = quantity<Dimension>("sleeveLength");
  const zipTravel = quantity<Dimension>("zipTravel");
  const wall = quantity<Dimension>("wall");
  const collarHeight = quantity<Dimension>("collarHeight");
  const collarLength = quantity<Dimension>("collarLength");
  const collarRadius = scaled(0.5, quantity<Dimension>("collarDiameter"));
  const zipStop = quantity<Dimension>("zipStop");
  const frontWidth = quantity<Dimension>("frontWidth");
  const pocketWidth = quantity<Dimension>("pocketWidth");
  const pocketMouth = quantity<Dimension>("pocketMouth");
  const pocketDepth = quantity<Dimension>("pocketDepth");
  const pocketRoom = quantity<Dimension>("pocketRoom");
  const pocketAcross = quantity<Dimension>("pocketAcross");
  const pocketDrop = quantity<Dimension>("pocketDrop");
  const lining = quantity<Dimension>("lining");
  const measure = {
    required: true,
    minimum: 0,
    maximum: null,
    unit: "m",
    open: "minimum",
    source: "Measure the rigid stage jacket in metres.",
  } as const;
  const track: Amount = sum(zipTravel, scaled(2, zipStop));
  const panel: Amount = difference(length, sleeveLength);
  const front: Amount = sum(scaled(0.5, depth), wall);
  const sideDepth: Amount = sum(
    scaled(2, front),
    quantity<Dimension>("backRoom"),
  );
  const shoulder: Amount = scaled(-1, sleeveLength);
  const opening: Amount = difference(width, scaled(2, frontWidth));
  const sleeveDepth: Amount = sum(sleeveWidth, scaled(2, wall));
  const collarOut: Amount = sum(scaled(0.5, wall), collarRadius);
  const collarZ: Amount = sum(front, collarOut);
  const collarEnd: Amount = scaled(0.5, collarLength);
  // The inner sleeve wall sits on the side seam, clear of the exit.
  const sleeveX: Amount = sum(scaled(0.5, sum(width, sleeveWidth)), wall);
  const sides = [
    {
      side: "left",
      sign: 1,
      center: sleeveX,
      x: scaled(0.5, width),
      outer: "max",
      inner: "min",
    },
    {
      side: "right",
      sign: -1,
      center: scaled(-1, sleeveX),
      x: scaled(-0.5, width),
      outer: "min",
      inner: "max",
    },
  ] as const;
  const collars = [
    {
      id: "grip",
      stripe: "hold-stripe",
      sign: 1,
      from: {
        part: null,
        offset: { x: scaled(-1, collarEnd), y: shoulder, z: collarZ },
      },
      to: {
        part: null,
        offset: { x: collarEnd, y: shoulder, z: collarZ },
      },
    },
    {
      id: "backCollar",
      stripe: "back-collar-stripe",
      sign: -1,
      from: {
        part: "back",
        align: { y: "max" as const },
        offset: { x: scaled(-1, collarEnd), z: scaled(-1, collarOut) },
      },
      to: {
        part: "back",
        align: { y: "max" as const },
        offset: { x: collarEnd, z: scaled(-1, collarOut) },
      },
    },
  ] as const;

  /** A rectangle round a place of a front panel, seen from before it. */
  const rectangle = (
    x: Amount,
    y: Amount,
    across: Amount,
    high: Amount,
  ): Readonly<Record<"x" | "y", Amount>>[] => {
    const half = { x: scaled(0.5, across), y: scaled(0.5, high) };
    return [
      { x: difference(x, half.x), y: difference(y, half.y) },
      { x: sum(x, half.x), y: difference(y, half.y) },
      { x: sum(x, half.x), y: sum(y, half.y) },
      { x: difference(x, half.x), y: sum(y, half.y) },
    ];
  };
  /** The bag hangs from the mouth's upper edge behind the panel. */
  const bagTop: Amount = difference(scaled(0.5, pocketMouth), pocketDrop);
  const bags = sides.flatMap(({ side, sign }) => {
    const x: Amount = scaled(sign, pocketAcross);
    const edge = sum(pocketWidth, lining);
    return [
      {
        id: `${side}-pocket-back`,
        size: { width: sum(edge, lining), height: pocketDepth, depth: lining },
        at: { x, y: bagTop, z: scaled(-1, pocketRoom) },
      },
      {
        id: `${side}-pocket-top`,
        size: { width: pocketWidth, height: lining, depth: pocketRoom },
        at: { x, y: bagTop, z: 0 },
      },
      {
        id: `${side}-pocket-bottom`,
        size: { width: pocketWidth, height: lining, depth: pocketRoom },
        at: {
          x,
          y: difference(sum(bagTop, lining), pocketDepth),
          z: 0,
        },
      },
      ...([-1, 1] as const).map((end) => ({
        id: `${side}-pocket-${end === 1 ? "left" : "right"}`,
        size: { width: lining, height: pocketDepth, depth: pocketRoom },
        at: { x: sum(x, scaled(scaled<never>(0.5, end), edge)), y: bagTop, z: 0 },
      })),
    ].map((panel) => ({ ...panel, side, on: `${side}-front` }));
  });

  return {
    type: "model", location, id: id ?? "stageJacket",
    name: "short-sleeve stage jacket",
    draw: withReference<Dimension>({
      family: "stageJacket", seed, fixed,
      units: STAGE_JACKET_UNITS,
      laws: STAGE_JACKET_LAWS,
      limits: {
        ...authoredLimits<Dimension>(STAGE_JACKET_UNITS, Object.fromEntries(
            Object.keys(STAGE_JACKET_LAWS).map((key) => [
              key,
              `The jacket has a ${key}.`,
            ]),
          )),
        width: measure, depth: measure, length: measure,
        sleeveWidth: measure, sleeveLength: measure, zipTravel: measure,
        mass: { ...measure, unit: "kg", source: "Weigh the assembled jacket." },
      },
      constraints: [
        { terms: { length: 1, sleeveLength: -1, zipTravel: -1, collarHeight: -1, zipStop: -2 }, minimum: 0,
          reason: "Leave the collar and the track beyond each zipper stop." },
        { terms: { depth: 1, sleeveWidth: -1 }, minimum: 0,
          reason: "The sleeve walls sit on the side seam." },
        { terms: { width: 1, frontWidth: -2 }, minimum: 0,
          reason: "The fronts leave the middle open." },
        { terms: { width: 0.5, shoulderSeam: -1 }, minimum: 0,
          reason: "Each shoulder is pinched on the back panel." },
        { terms: { frontWidth: 0.5, pocketAcross: -1, pocketWidth: -0.5, lining: -1 }, minimum: 0,
          reason: "The pocket lies within its front." },
        { terms: { length: 0.5, sleeveLength: -0.5, pocketDrop: -1, pocketDepth: -1, pocketMouth: 0.5 }, minimum: 0,
          reason: "The pocket's bag ends above the hem." },
        { terms: { pocketDepth: 1, pocketMouth: -1, lining: -1 }, minimum: 0,
          reason: "The pocket's bag reaches below its mouth." },
      ],
    }, STAGE_JACKET_REFERENCE),
    parts: [
      {
        id: "back",
        ...sheetOf(sheet, "y", ["leftShoulderSeam", "rightShoulderSeam"]),
        color: cloth,
        shape: { type: "box", width, height: panel, depth: wall },
      },
      ...bags.map(
        ({ id, size, side }): Node<IAutoMovieModelElement> => ({
          id,
          color: seam,
          ...sheetOf(sheet, /-(top|bottom)$/.test(id) ? "x" : "y", [`${side}Pocket`]),
          shape: { type: "box", ...size },
        }),
      ),
      ...sides.flatMap(({ side, sign }): Node<IAutoMovieModelElement>[] => [
        {
          id: `${side}-front`,
          color: cloth,
          shape: {
            type: "extrusion",
            depth: wall,
            outer: rectangle(0, 0, frontWidth, panel),
            holes: [
              rectangle(
                scaled(sign, pocketAcross),
                scaled(-1, pocketDrop),
                pocketWidth,
                pocketMouth,
              ),
            ],
          },
          ...sheetOf(sheet, "y", [frontSeam(side)]),
        },
        {
          id: `${side}-side`,
          ...sheetOf(sheet, "y", [`${side}ShoulderSeam`]),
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
            ...sheetOf(sheet, "y", [`${side}SleeveMouth`]),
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
            ...sheetOf(sheet, "y", [`${side}SleeveMouth`]),
          }),
        ),
      ]),
      {
        id: "collar-band",
        ...sheetOf(sheet, "y", ["grip"]),
        color: seam,
        shape: { type: "box", width: opening, height: collarHeight, depth: wall },
      },
      {
        id: "closurePath",
        color: zipper,
        shape: {
          type: "box",
          width: opening,
          height: track,
          depth: wall,
        },
      },
      {
        id: "zipPull",
        color: pull,
        shape: {
          type: "box",
          width: quantity<Dimension>("pullWidth"),
          height: quantity<Dimension>("pullHeight"),
          depth: wall,
        },
      },
      ...collars.map(
        ({ stripe, from, to }): Node<IAutoMovieModelElement> => ({
          id: stripe,
          color: collar,
          shape: {
            type: "strut",
            radius: collarRadius,
            from,
            to,
          },
        }),
      ),
    ],
    connections: [
      ...bags.map(
        ({ id, at, on }): Node<IAutoMovieModelConnection> => ({
          parent: { part: on, align: { z: "min" }, offset: at },
          child: { part: id, align: { y: "max", z: "max" } },
        }),
      ),
      ...sides.flatMap(
        (
          { side, x, center, outer, inner },
        ): Node<IAutoMovieModelConnection>[] => [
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
          offset: { x: scaled(-0.5, width), y: scaled(-1, sum(collarHeight, track)) },
        },
        child: { part: "closurePath", align: { y: "min", z: "min" } },
      },
      {
        parent: {
          part: "closurePath",
          align: { y: "min" },
          offset: { y: zipStop, z: wall },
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
    sites: touching([
      ...sides.flatMap(
        ({
          side,
          center,
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>>[] => [
          {
            id: `${side}SleeveMouth`,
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
        }): Node<IAutoMovieModelSite<AutoMovieArchetypeStageJacket.Affordance>> => ({
          id,
          symmetry: "round",
          at: {
            part: stripe,
            axes: "model",
            facing: { out: { x: 0, y: 0, z: sign } },
          },
          aperture: quantity<Dimension>("collarDiameter"),
          length: collarLength,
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
              id: `${side}Lapel`,
              symmetry: "none",
              at: {
                part: `${side}-front`,
                align: { x: inner, y: "max", z: "max" },
                // The middle of the panel's upper half.
                offset: { y: scaled(-0.25, panel) },
                facing: { out, along },
              },
              aperture: wall,
            },
            {
              id: `front${suffix}Edge`,
              symmetry: "none",
              at: {
                part: `${side}-front`,
                align: { x: inner, z: "max" },
                // The middle of its lower half.
                offset: { y: scaled(-0.25, panel) },
                facing: { out, along },
              },
              aperture: wall,
            },
            {
              id: `${side}Pocket`,
              at: {
                part: `${side}-front`,
                align: { z: "max" },
                offset: {
                  x: scaled(sign, pocketAcross),
                  y: scaled(-1, pocketDrop),
                },
                facing: { out, along: { x: 1, y: 0, z: 0 } },
              },
              width: pocketWidth,
              height: pocketMouth,
            },
            {
              id: `${side}ShoulderSeam`,
              symmetry: "none",
              at: {
                part: "back",
                align: { y: "max", z: "min" },
                offset: { x: scaled(sign, quantity<Dimension>("shoulderSeam")) },
                facing: { out: { x: 0, y: 0, z: -1 }, along },
              },
              aperture: wall,
            },
            {
              id: frontSeam(side),
              at: { part: `${side}-front`, align: { y: "max" } },
              width: quantity<Dimension>("frontWidth"),
              depth: wall,
            },
          ];
        },
      ),
      { id: "wear", at: { part: null } },
    ]),
    physics: { mass: quantity<Dimension>("mass"), material: "composite", acoustic: "soft" },
  };
}

/** The site of the seam from which a front hangs. */
function frontSeam(
  side: "left" | "right",
): AutoMovieArchetypeStageJacket.Affordance {
  return side === "left" ? "frontLeftSeam" : "frontRightSeam";
}
type Dimension = AutoMovieArchetypeStageJacket.Dimension;
type Amount = IAutoMovieModelDeclaration.IBind<number, Dimension>;

type Node<Value> = IAutoMovieModelDeclaration.INode<Value, Dimension>;
