import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { statedOrPublished } from "../authored-measures/statedOrPublished";
import { touching } from "../contact-surfaces/touching";
import { NECKLACE_BANDS } from "./NECKLACE_BANDS";
import { NECKLACE_CLASP } from "./NECKLACE_CLASP";
import { NECKLACE_PIECES } from "./NECKLACE_PIECES";
import { NECKLACE_SIDE } from "./NECKLACE_SIDE";
import { NECKLACE_UNITS } from "./NECKLACE_UNITS";

type NecklaceDimension = AutoMovieArchetypeNecklace.Dimension;

/**
 * The look of each kind and its authored sizes where the author states none: the
 * thread's radius and the clasp in metres, and the hold's angle.
 */
const LOOKS = {
  chain: {
    name: "necklace",
    color: "#d4af37",
    material: "steel",
    sizes: { thread: 0.0015, hold: NECKLACE_CLASP, claspLength: 0.012 },
  },
  ribbon: {
    name: "neck medal",
    color: "#1f4fa3",
    material: "composite",
    sizes: { thread: 0.004, hold: NECKLACE_SIDE },
  },
} as const;

/**
 * An elliptical necklace lying in model XZ with its back at the origin and its
 * pendant toward `+Z`.
 *
 * The drawn length is the ellipse's perimeter and the drawn breadth its width
 * across the neck.
 *
 * @todo Waits for the engine to hang a limp line of given length between and
 *   over bodies. Then the loop falls over the neck and the chest, opens at its
 *   clasp, and this ellipse is only how it lies on a table.
 */
export function createNecklaceArchetype(
  params: AutoMovieArchetypeNecklace.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecklace.Affordance,
  NecklaceDimension
> {
  const kind: AutoMovieArchetypeNecklace.Kind = params.kind;
  const draw: IAutoMovieModelDraw<
    NecklaceDimension,
    { kind: AutoMovieArchetypeNecklace.Kind }
  > = {
    family: kind === "ribbon" ? "neckMedal" : "necklace",
    units: NECKLACE_UNITS,
    seed,
    fixed: { ...LOOKS[kind].sizes, ...params },
    limits: {
      thread: {
        ...authoredLimit("m", "The thread is thinner than the loop is wide."),
        maximum: "semiBreadth",
        open: "both",
      },
      hold: {
        ...authoredLimit("degrees", "The two holds lie on either side of the back."),
        maximum: 180,
        open: "both",
      },
    },
    choices: {
      kind: {
        value: kind,
        options: {
          chain: measured("chain", {
            claspLength: authoredLimit("m", "A chain has a clasp."),
          }),
          ribbon: measured("ribbon"),
        },
      },
    },
    laws: {
      semiBreadth: {
        operator: "*",
        left: 0.5,
        right: { dimension: "breadth" },
      },
      semiDepth: {
        type: "ellipse-complement",
        perimeter: "length",
        x: "semiBreadth",
      },
    },
  };
  /** The measured sizes of one kind, each the author's or drawn from its range. */
  function measured(
    of: AutoMovieArchetypeNecklace.Kind,
    limits: IAutoMovieModelDraw<NecklaceDimension>["limits"] = {},
  ) {
    const own = statedOrPublished<NecklaceDimension>(
      NECKLACE_BANDS[of],
      NECKLACE_UNITS,
      params,
    );
    return { bands: own.bands, limits: { ...own.limits, ...limits } };
  }
  const { name, color, material } = LOOKS[kind];
  const thread = quantity<NecklaceDimension>("thread");
  const hold = quantity<NecklaceDimension>("hold");
  const clasp = quantity<NecklaceDimension>("claspLength");
  const semiBreadth = { dimension: "semiBreadth" } as const;
  const semiDepth = { dimension: "semiDepth" } as const;
  const radius = {
    operator: "*",
    left: 0.5,
    right: { dimension: "disc" },
  } as const;
  const aperture = scaled<NecklaceDimension>(2, thread);
  // The clear opening stays inside the thread on both sides.
  const openingWidth = difference(
    quantity<NecklaceDimension>("breadth"),
    aperture,
  );
  const openingHeight = difference(
    scaled<NecklaceDimension>(2, semiDepth),
    aperture,
  );
  /** A point of the loop at an angle of its ellipse, `-90` at the back centre. */
  const round = (
    angle: IAutoMovieModelDeclaration.IBind<number, NecklaceDimension>,
  ): IAutoMovieModelDeclaration.IBind<
    IAutoMovieModelAnchor & { part: string },
    NecklaceDimension
  > => ({
    part: "loop",
    station: { arc: 0, angle },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name,
    draw,
    parts: [
      {
        id: "loop",
        shape: {
          type: "path",
          radius: thread,
          closed: true,
          points: [
            {
              center: { x: 0, y: 0 },
              radii: {
                x: semiBreadth,
                y: semiDepth,
              },
              from: -90,
              to: 270,
              segments: NECKLACE_PIECES,
            },
          ],
        },
        color,
      },
      {
        id: "pendant",
        shape: {
          type: "cylinder",
          radius,
          height: 0.004,
        },
        color: "#c9a227",
      },
      ...(kind === "chain"
        ? ([
            {
              id: "claspBody",
              shape: {
                type: "strut",
                radius: scaled<NecklaceDimension>(0.2, clasp),
                from: { part: null, offset: { x: scaled<NecklaceDimension>(-0.5, clasp) } },
                to: { part: null, offset: { x: scaled<NecklaceDimension>(0.5, clasp) } },
              },
              color,
            },
            {
              id: "claspGate",
              shape: {
                type: "strut",
                radius: scaled<NecklaceDimension>(0.06, clasp),
                from: {
                  part: null,
                  offset: {
                    x: scaled<NecklaceDimension>(-0.3, clasp),
                    y: scaled<NecklaceDimension>(0.2, clasp),
                  },
                },
                to: {
                  part: null,
                  offset: {
                    x: scaled<NecklaceDimension>(0.45, clasp),
                    y: scaled<NecklaceDimension>(0.2, clasp),
                  },
                },
              },
              color,
            },
          ] as const)
        : []),
    ],
    joints:
      kind === "chain"
        ? [
            {
              id: "clasp",
              kind: "hinge",
              at: {
                part: null,
                offset: {
                  x: scaled<NecklaceDimension>(-0.3, clasp),
                  y: scaled<NecklaceDimension>(0.2, clasp),
                },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
              },
              travel: CLASP_OPENING,
              carries: ["claspGate"],
            },
          ]
        : [],
    connections: [
      {
        parent: { part: null, facing: { out: { x: 0, y: 0, z: -1 } } },
        child: round(-90),
      },
      {
        // The disc lies in the loop's plane, its rim on the loop's front.
        parent: { ...round(90), reach: { y: radius } },
        child: { part: "pendant", turn: { x: 90 } },
      },
    ],
    sites: touching([
      {
        id: "wear",
        kind: "socket",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "front",
        kind: "socket",
        at: {
          part: "pendant",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "opening",
        kind: "aperture",
        at: {
          part: null,
          offset: { z: thread },
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
        width: openingWidth,
        height: openingHeight,
      },
      {
        id: "holdLeft",
        kind: "handle",
        symmetry: "round",
        at: round(difference<NecklaceDimension>(hold, 90)),
        grip: "lateral",
        aperture,
      },
      {
        id: "holdRight",
        kind: "handle",
        symmetry: "round",
        at: round(difference<NecklaceDimension>(scaled(-1, hold), 90)),
        grip: "lateral",
        aperture,
      },
    ]),
    physics: {
      mass: { dimension: "mass" },
      material,
      acoustic: "metal",
    },
  };
}

/** How far a clasp's gate swings open, degrees. */
const CLASP_OPENING: number = 40;
