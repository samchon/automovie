import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
  IAutoMovieModelDraw,
} from "@automovie/interface";

import type { AutoMovieArchetypeNecklace } from "../../models/props/equipment/AutoMovieArchetypeNecklace";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sidesAlike } from "../contact-surfaces/sidesAlike";
import { touching } from "../contact-surfaces/touching";
import { cordOf } from "../yielding-parts/cordOf";
import { NECKLACE_BANDS } from "./NECKLACE_BANDS";
import { NECKLACE_FORMS } from "./NECKLACE_FORMS";
import { NECKLACE_SIZES } from "./NECKLACE_SIZES";
import { NECKLACE_UNITS } from "./NECKLACE_UNITS";

type NecklaceDimension = AutoMovieArchetypeNecklace.Dimension;

/** The name under which each kind is drawn. */
const FAMILIES: Readonly<Record<AutoMovieArchetypeNecklace.Kind, string>> = {
  chain: "necklace",
  ribbon: "neckMedal",
};

/**
 * An elliptical necklace lying in model XZ with its back at the origin and its
 * pendant toward `+Z`.
 *
 * The drawn length is the ellipse's perimeter and the drawn breadth its width
 * across the neck.
 *
 * With its `matter` the loop is limp, held at the nape and with the pendant on it.
 * Without, it is stiff as it lies on the neck.
 */
export function createNecklaceArchetype(
  params: AutoMovieArchetypeNecklace.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeNecklace.Affordance,
  NecklaceDimension
> {
  const { matter, form: own, colors, ...stated } = params;
  const kind: AutoMovieArchetypeNecklace.Kind = params.kind;
  const form: AutoMovieArchetypeNecklace.IForm = {
    ...NECKLACE_FORMS[kind],
    ...own,
  };
  const { name, material, clasp: closing } = form;
  const color: string = colors?.loop ?? form.color;
  const draw: IAutoMovieModelDraw<NecklaceDimension> = {
    family: FAMILIES[kind],
    units: NECKLACE_UNITS,
    seed,
    fixed: { ...NECKLACE_SIZES[kind], ...stated },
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
      discThickness: authoredLimit("m", "The pendant has a thickness."),
      ...(closing !== null
        ? { claspLength: authoredLimit("m", "A chain has a clasp.") }
        : {}),
    },
    choices: {
      kind: {
        value: kind,
        options: {
          chain: { bands: NECKLACE_BANDS.chain },
          ribbon: { bands: NECKLACE_BANDS.ribbon },
        },
      },
      parts: foreignSizes<NecklaceDimension>(
        NECKLACE_UNITS,
        (Object.keys(NECKLACE_UNITS) as NecklaceDimension[]).filter(
          (size) => size !== "claspLength" || closing !== null,
        ),
      ),
    },
    laws: {
      semiBreadth: {
        operator: "*",
        left: 0.5,
        right: { dimension: "breadth" },
      },
      semiDepth: {
        type: "solve",
        measure: {
          outline: [
            {
              center: { x: 0, y: 0 },
              radii: { x: { dimension: "semiBreadth" }, y: { dimension: "semiDepth" } },
              from: 0,
              to: 360,
            },
          ],
        },
        value: { dimension: "length" },
        // No ellipse is shorter than four times one of its semi-axes.
        minimum: 0,
        maximum: scaled<NecklaceDimension>(1 / 4, quantity("length")),
      },
    },
  };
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
              segments: PIECES,
            },
          ],
        },
        color,
        ...cordOf(matter, ["wear"], ["pendant"]),
      },
      {
        id: "pendant",
        shape: {
          type: "cylinder",
          radius,
          height: quantity<NecklaceDimension>("discThickness"),
        },
        color: colors?.pendant ?? form.pendant,
      },
      ...(closing !== null
        ? ([
            {
              id: "claspBody",
              shape: {
                type: "strut",
                radius: scaled<NecklaceDimension>(closing.body, clasp),
                from: { part: null, offset: { x: scaled<NecklaceDimension>(-0.5, clasp) } },
                to: { part: null, offset: { x: scaled<NecklaceDimension>(0.5, clasp) } },
              },
              color,
            },
            {
              id: "claspGate",
              shape: {
                type: "strut",
                radius: scaled<NecklaceDimension>(closing.gate, clasp),
                from: {
                  part: null,
                  offset: {
                    x: scaled<NecklaceDimension>(closing.hinge, clasp),
                    y: scaled<NecklaceDimension>(closing.body, clasp),
                  },
                },
                to: {
                  part: null,
                  offset: {
                    x: scaled<NecklaceDimension>(closing.tip, clasp),
                    y: scaled<NecklaceDimension>(closing.body, clasp),
                  },
                },
              },
              color,
            },
          ] as const)
        : []),
    ],
    joints:
      closing !== null
        ? [
            {
              id: "clasp",
              kind: "hinge",
              at: {
                part: null,
                offset: {
                  x: scaled<NecklaceDimension>(closing.hinge, clasp),
                  y: scaled<NecklaceDimension>(closing.body, clasp),
                },
                facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 1, y: 0, z: 0 } },
              },
              travel: closing.opening,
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
    fits: [
      { parts: ["loop", "pendant"], depth: thread },
      ...(closing === null
        ? []
        : [
            { parts: ["loop", "claspBody"], depth: thread },
            {
              parts: ["claspBody", "claspGate"],
              depth: scaled<NecklaceDimension>(closing.gate, clasp),
            },
          ]),
    ],
    sites: touching([
      {
        id: "wear",
        at: { part: null, facing: { out: { x: 0, y: 0, z: 1 } } },
      },
      {
        id: "face",
        at: {
          part: "pendant",
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
      {
        id: "mouth",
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
        symmetry: "round",
        at: round(difference<NecklaceDimension>(hold, 90)),
        aperture,
      },
      {
        id: "holdRight",
        symmetry: "round",
        at: round(difference<NecklaceDimension>(scaled(-1, hold), 90)),
        aperture,
      },
    ]),
    // A clasp opens to one side only.
    ...(closing === null
      ? { rig: { symmetries: sidesAlike([["holdLeft", "holdRight"]]) } }
      : {}),
    physics: {
      mass: { dimension: "mass" },
      material,
      acoustic: "metal",
    },
  };
}

/** How many straight pieces draw the loop. */
const PIECES: number = 24;
