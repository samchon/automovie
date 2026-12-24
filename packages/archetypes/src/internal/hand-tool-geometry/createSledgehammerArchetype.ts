import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelElement,
} from "@automovie/interface";

import type { AutoMovieArchetypeSledgehammer } from "../../models/props/equipment/AutoMovieArchetypeSledgehammer";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { openLaws } from "../authored-measures/openLaws";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { touching } from "../contact-surfaces/touching";
import { sectionBar } from "../device-parts/sectionBar";
import { SLEDGEHAMMER_HANDLE_DENSITY } from "./SLEDGEHAMMER_HANDLE_DENSITY";
import { SLEDGEHAMMER_HANDLE_RADIUS } from "./SLEDGEHAMMER_HANDLE_RADIUS";
import { SLEDGEHAMMER_UNITS } from "./SLEDGEHAMMER_UNITS";

type Dimension = AutoMovieArchetypeSledgehammer.Dimension;

const STEEL: string = "#5c6066";

/** Authored sizes of a head whose author states none, metres. */
const HEADS: Readonly<
  Record<
    AutoMovieArchetypeSledgehammer.Kind,
    Readonly<Partial<Record<Dimension, number>>>
  >
> = {
  sledgehammer: { headWidth: 0.08, headHeight: 0.08 },
  pickaxe: { head: 0.56, headWidth: 0.04, headHeight: 0.08 },
};

/** Share of a pick's half length that the eye keeps thick. */
const EYE: number = 0.12;

/** Width of a pick's point as a share of its head's. */
const POINT: number = 0.25;

/**
 * A pick's head, one arm to a point toward `+Z` and one to a chisel edge toward
 * `-Z`, both falling away from the ends of the level eye in one curve, so that
 * the head stands on its eye.
 */
function pickHead(): IAutoMovieModelDeclaration.INode<
  IAutoMovieModelElement,
  Dimension
> {
  return sectionBar<Dimension>(
    "head",
    // Along local Y through the eye, local Z down, as the connection turns it.
    [-1, -0.75, -0.5, -EYE, EYE, 0.5, 0.75, 1].map((out) => {
      const arm: number = (Math.abs(out) - EYE) / (1 - EYE);
      return {
        y: scaled(0.5 * out, quantity("head")),
        width: scaled(
          out > 0 ? 1 - (1 - POINT) * arm : 1,
          quantity("headWidth"),
        ),
        depth: scaled(1 - 0.9 * arm, quantity("headHeight")),
        z: scaled(arm ** 2, quantity("droop")),
      };
    }),
    STEEL,
  );
}

/**
 * A sledgehammer or a pickaxe standing on its head, the handle up `+Y` and the
 * striking end toward `+Z`.
 */
export function createSledgehammerArchetype(
  params: AutoMovieArchetypeSledgehammer.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeSledgehammer.Affordance,
  Dimension
> {
  const { kind } = params;
  const pick: boolean = kind === "pickaxe";
  const height = quantity<Dimension>("headHeight");
  const stated: Readonly<Partial<Record<Dimension, number>>> = params;
  const open = Object.fromEntries(
    Object.entries({
      ...HEADS[kind],
      handleDiameter: 2 * SLEDGEHAMMER_HANDLE_RADIUS,
    }).filter(([name]) => stated[name as Dimension] === undefined),
  );
  const head = authoredLimit<Dimension>("m", "The head's length along Z.");
  return {
    type: "model",
    location: params.location,
    id: params.id ?? kind,
    name: pick ? "a pickaxe" : "a sledgehammer",
    draw: {
      family: "sledgehammer",
      units: SLEDGEHAMMER_UNITS,
      seed,
      fixed: { ...params, ...open },
      limits: {
        length: {
          ...authoredLimit<Dimension>(
            "m",
            "The tool's overall length, its handle standing out of the head.",
          ),
          minimum: "headHeight",
        },
        headWidth: authoredLimit("m", "The head's width across the handle."),
        headHeight: authoredLimit("m", "The head's height along the handle."),
        handleDiameter: authoredLimit("m", "The hands close round the handle."),
        headMass: authoredLimit("kg", "The striking head's mass."),
        mass: authoredLimit("kg", "The whole tool's mass."),
      },
      choices: {
        kind: {
          value: kind,
          options: {
            sledgehammer: { limits: { head } },
            pickaxe: {
              limits: {
                head,
                ...(stated.droop === undefined
                  ? {}
                  : {
                      droop: authoredLimit<Dimension>(
                        "m",
                        "The pick's arms fall away from its eye.",
                      ),
                    }),
              },
            },
          },
        },
      },
      laws: pick
        ? openLaws<Dimension>(stated, {
            droop: scaled(0.42, quantity("headHeight")),
          })
        : {},
    },
    parts: [
      {
        ...(pick
          ? pickHead()
          : {
              id: "head",
              shape: {
                type: "box" as const,
                width: quantity<Dimension>("headWidth"),
                height,
                depth: quantity<Dimension>("head"),
              },
              color: STEEL,
            }),
        mass: quantity<Dimension>("headMass"),
      },
      {
        id: "handle",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("handleDiameter")),
          // Up from the head's eye to the overall length.
          from: {
            part: "head",
            // A pick's head lies on its side in its own frame.
            align: pick ? ({ z: "min" } as const) : ({ y: "max" } as const),
          },
          to: { part: null, offset: { y: quantity("length") } },
        },
        color: "#b98d5b",
        leastDensity: SLEDGEHAMMER_HANDLE_DENSITY,
      },
    ],
    // A pick whose arms fall below its eye would stand on their ends.
    relations: [{ type: "above", things: ["head"] }],
    connections: [
      {
        parent: {
          part: null,
          offset: { y: scaled(0.5, height) },
          turn: { x: pick ? 90 : 0 },
        },
        child: { part: "head" },
      },
    ],
    sites: touching([
      {
        id: "face",
        kind: "surface",
        direction: "normal",
        at: {
          part: null,
          offset: {
            y: pick
              ? difference(scaled(0.5, height), quantity("droop"))
              : scaled(0.5, height),
            z: scaled(0.5, quantity("head")),
          },
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: scaled(pick ? POINT : 1, quantity("headWidth")),
      },
      {
        id: "shaft",
        kind: "bar",
        symmetry: "round",
        at: {
          part: "handle",
          facing: { out: { x: 0, y: 0, z: -1 }, along: "y" },
        },
        grip: "two-hand",
        aperture: quantity("handleDiameter"),
        // The handle the hands hold, above the head.
        length: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "handle", align: { y: "max" } },
          ],
        },
      },
    ]),
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
