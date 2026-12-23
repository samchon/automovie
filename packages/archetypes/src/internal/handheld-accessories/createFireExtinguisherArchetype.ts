import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelDeclaration,
} from "@automovie/interface";

import type { AutoMovieArchetypeFireExtinguisher } from "../../models/props/equipment/AutoMovieArchetypeFireExtinguisher";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { boxPart } from "../device-parts/boxPart";
import { FIRE_EXTINGUISHER_MODELS } from "./FIRE_EXTINGUISHER_MODELS";

type Dimension = AutoMovieArchetypeFireExtinguisher.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

/**
 * Authored sizes of the head, metres, the same on every cylinder: the valve,
 * the carrying handle on it, the lever between two cheeks that hold its pin,
 * the web under the lever that the safety pin stops, and that pin with its
 * ring.
 */
const HEAD = {
  height: 0.08,
  valve: { width: 0.03, height: 0.04, depth: 0.04 },
  bar: 0.025,
  handle: 0.012,
  lever: 0.01,
  gap: 0.013,
  cheek: { width: 0.006, depth: 0.02 },
  web: { width: 0.012, depth: 0.008 },
  pin: { radius: 0.003, back: -0.01, end: 0.022, pull: 0.04 },
  ring: { radius: 0.011, wire: 0.0015 },
  horn: { radius: 0.01, height: 0.028 },
  tip: 0.01,
} as const;

const BLACK: string = "#2a2a2a";
const METAL: string = "#c9ccd0";

/**
 * A stored-pressure fire extinguisher standing on its base: a cylinder, a valve
 * on its shoulder, the carrying handle and the lever over it, the safety pin
 * between the two and the horn ahead of them.
 *
 * The handle and lever reach back, and the horn forward, by half the width.
 */
export function createFireExtinguisherArchetype(
  params: AutoMovieArchetypeFireExtinguisher.IParams,
): IAutoMovieModelDeclaration<
  AutoMovieArchetypeFireExtinguisher.Affordance,
  Dimension
> {
  const { kind = "lb5", height, width, diameter, mass } = params;
  const reach: Bind = scaled(0.5, quantity("width"));
  const bar: Bind = sum(reach, 0.5 * HEAD.valve.depth);
  const shoulder: Anchor = { part: "cylinder", align: { y: "max" } };
  // The pin lies on the handle, and the lever's web on the pin.
  const pinAt: number = HEAD.valve.height + HEAD.handle + HEAD.pin.radius;
  const palm: Anchor = {
    part: "lever",
    align: { y: "max", z: "max" },
    offset: { z: -HEAD.valve.depth },
  };
  const fingers: Anchor = { part: "handle", align: { y: "min", z: "min" } };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "extinguisher",
    name: "fire extinguisher",
    draw: {
      family: "fireExtinguisher",
      units: { height: "m", width: "m", diameter: "m", mass: "kg" },
      fixed: { height, width, diameter, mass },
      choices: {
        kind: {
          value: kind,
          options: {
            lb2_5: { figures: FIRE_EXTINGUISHER_MODELS.lb2_5 },
            lb5: { figures: FIRE_EXTINGUISHER_MODELS.lb5 },
            lb10: { figures: FIRE_EXTINGUISHER_MODELS.lb10 },
            lb10Short: { figures: FIRE_EXTINGUISHER_MODELS.lb10Short },
            lb20: { figures: FIRE_EXTINGUISHER_MODELS.lb20 },
            lb30: { figures: FIRE_EXTINGUISHER_MODELS.lb30 },
            authored: {
              limits: {
                height: {
                  ...authoredLimit("m", "The head stands on a cylinder."),
                  minimum: HEAD.height,
                },
                diameter: {
                  ...authoredLimit("m", "The valve stands on the shoulder."),
                  minimum: HEAD.valve.depth,
                },
                width: {
                  ...authoredLimit(
                    "m",
                    "The horn sprays past the cylinder's side.",
                  ),
                  minimum: "diameter",
                },
                mass: authoredLimit("kg", "The filled unit has a mass."),
              },
            },
          },
        },
      },
    },
    parts: [
      {
        id: "cylinder",
        shape: {
          type: "cylinder",
          radius: scaled(0.5, quantity("diameter")),
          height: difference(quantity("height"), HEAD.height),
        },
        color: "#b3201b",
      },
      boxPart(
        "valve",
        HEAD.valve.width,
        HEAD.valve.height,
        HEAD.valve.depth,
        "#3a3a3a",
      ),
      boxPart("handle", HEAD.bar, HEAD.handle, bar, BLACK),
      boxPart("lever", HEAD.bar, HEAD.lever, bar, BLACK),
      boxPart(
        "web",
        HEAD.web.width,
        HEAD.gap - 2 * HEAD.pin.radius,
        HEAD.web.depth,
        BLACK,
      ),
      ...(["cheekLeft", "cheekRight"] as const).map((id) =>
        boxPart<Dimension>(
          id,
          HEAD.cheek.width,
          HEAD.height - HEAD.valve.height,
          HEAD.cheek.depth,
          "#3a3a3a",
        ),
      ),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: HEAD.pin.radius,
          from: {
            ...shoulder,
            offset: { x: -HEAD.pin.end, y: pinAt, z: HEAD.pin.back },
          },
          to: {
            ...shoulder,
            offset: { x: HEAD.pin.end, y: pinAt, z: HEAD.pin.back },
          },
        },
        color: METAL,
      },
      {
        id: "pinRing",
        shape: {
          type: "torus",
          radius: HEAD.ring.radius,
          tube: HEAD.ring.wire,
        },
        color: METAL,
      },
      {
        id: "horn",
        shape: {
          type: "strut",
          radius: HEAD.horn.radius,
          from: {
            ...shoulder,
            offset: { y: HEAD.horn.height, z: 0.5 * HEAD.valve.depth },
          },
          to: { ...shoulder, offset: { y: HEAD.horn.height, z: reach } },
        },
        color: BLACK,
      },
    ],
    connections: [
      {
        parent: { part: null },
        child: { part: "cylinder", align: { y: "min" } },
      },
      { parent: shoulder, child: { part: "valve", align: { y: "min" } } },
      {
        parent: { part: "valve", align: { y: "max", z: "max" } },
        child: { part: "handle", align: { y: "min", z: "max" } },
      },
      {
        parent: {
          part: "handle",
          align: { y: "max", z: "max" },
          offset: { y: HEAD.gap },
        },
        child: { part: "lever", align: { y: "min", z: "max" } },
      },
      {
        parent: {
          part: "lever",
          align: { y: "min", z: "max" },
          offset: { z: HEAD.pin.back - 0.5 * HEAD.valve.depth },
        },
        child: { part: "web", align: { y: "max" } },
      },
      ...(
        [
          ["cheekLeft", 1, "min"],
          ["cheekRight", -1, "max"],
        ] as const
      ).map(([part, side, inner]) => ({
        parent: {
          part: "valve",
          align: { y: "max" as const, z: "max" as const },
          offset: { x: 0.5 * side * HEAD.bar },
        },
        child: {
          part,
          align: { x: inner, y: "min" as const, z: "max" as const },
        },
      })),
      {
        parent: {
          part: "pin",
          align: { y: "max" },
          axes: "model",
          offset: { x: HEAD.ring.radius },
          turn: { x: 90 },
        },
        child: { part: "pinRing" },
      },
    ],
    joints: [
      {
        // @todo The joint that locks another is missing: when a joint can name
        // the slider that must have reached its end first, `lever` names `pin`.
        // Until then only the web's contact with the pin keeps it shut.
        id: "lever",
        kind: "hinge",
        rides: null,
        at: {
          part: "lever",
          align: { z: "max" },
          offset: { z: -0.5 * HEAD.cheek.depth },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: {
          point: { part: "lever", align: { y: "min", z: "min" } },
          plane: { part: "handle", align: { y: "max" } },
        },
        carries: ["lever", "web"],
      },
      {
        // The lever's free end, pressed with it.
        id: "leverTip",
        kind: "button",
        at: {
          part: "lever",
          align: { y: "max", z: "min" },
          offset: { z: HEAD.tip },
        },
        carries: [],
        rides: "lever",
      },
      {
        id: "pin",
        kind: "slider",
        at: {
          ...shoulder,
          offset: { x: HEAD.pin.end, y: pinAt, z: HEAD.pin.back },
        },
        travel: HEAD.pin.pull,
        carries: ["pin", "pinRing"],
      },
    ],
    sites: [
      {
        // One hand squeezes the lever to the carrying handle, the palm on the
        // lever and the fingers under the handle behind the valve.
        id: "handle",
        kind: "handle",
        symmetry: "none",
        rides: null,
        at: {
          ...fingers,
          spread: { to: palm, space: "between", index: 1, count: 3 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        grip: "power",
        aperture: {
          between: [
            { part: "handle", align: { y: "min" } },
            { part: "lever", align: { y: "max" } },
          ],
        },
        length: {
          between: [
            { part: "handle", align: { z: "min" } },
            {
              part: "handle",
              align: { z: "max" },
              offset: { z: -HEAD.valve.depth },
            },
          ],
        },
      },
      {
        id: "ring",
        kind: "handle",
        symmetry: "round",
        at: { part: "pinRing", axes: "model", facing: { out: { x: 0, y: 1, z: 0 } } },
        rides: "pin",
        grip: "precision",
        aperture: 2 * (HEAD.ring.radius + HEAD.ring.wire),
        length: 2 * (HEAD.ring.radius + HEAD.ring.wire),
      },
      {
        id: "nozzle",
        kind: "socket",
        at: {
          part: "horn",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ],
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
