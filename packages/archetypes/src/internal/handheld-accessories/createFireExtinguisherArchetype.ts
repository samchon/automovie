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
import { touching } from "../contact-surfaces/touching";
import { boxPart } from "../device-parts/boxPart";
import { FIRE_EXTINGUISHER_COLORS } from "./FIRE_EXTINGUISHER_COLORS";
import { FIRE_EXTINGUISHER_HEAD } from "./FIRE_EXTINGUISHER_HEAD";
import { FIRE_EXTINGUISHER_MODELS } from "./FIRE_EXTINGUISHER_MODELS";
import { FIRE_EXTINGUISHER_UNITS } from "./FIRE_EXTINGUISHER_UNITS";

type Dimension = AutoMovieArchetypeFireExtinguisher.Dimension;
type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;
type Anchor = IAutoMovieModelDeclaration.IBind<IAutoMovieModelAnchor, Dimension>;

const HEAD_KEYS = Object.keys(
  FIRE_EXTINGUISHER_HEAD,
) as AutoMovieArchetypeFireExtinguisher.HeadDimension[];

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
  const colors = { ...FIRE_EXTINGUISHER_COLORS, ...params.colors };
  // The head: the valve, the carrying handle on it, the lever between two cheeks
  // that hold its pin, the web under the lever that the safety pin stops, and
  // that pin with its ring.
  const q = (dimension: Dimension) => quantity<Dimension>(dimension);
  const pinRadius: Bind = scaled(0.5, q("pinDiameter"));
  const pinBack: Bind = scaled(-1, q("pinSetback"));
  const reach: Bind = scaled(0.5, quantity("width"));
  const bar: Bind = sum(reach, scaled(0.5, q("valveDepth")));
  const shoulder: Anchor = { part: "cylinder", align: { y: "max" } };
  // The pin lies on the handle, and the lever's web on the pin.
  const pinAt: Bind = sum(
    sum(q("valveHeight"), q("handleThickness")),
    pinRadius,
  );
  const palm: Anchor = {
    part: "lever",
    align: { y: "max", z: "max" },
    offset: { z: scaled(-1, q("valveDepth")) },
  };
  const fingers: Anchor = { part: "handle", align: { y: "min", z: "min" } };
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "extinguisher",
    name: "fire extinguisher",
    draw: {
      family: "fireExtinguisher",
      units: FIRE_EXTINGUISHER_UNITS,
      fixed: { ...FIRE_EXTINGUISHER_HEAD, ...params.head, height, width, diameter, mass },
      limits: {
        ...Object.fromEntries(
          HEAD_KEYS.map((key) => [
            key,
            authoredLimit<Dimension>("m", `The head has a ${key}.`),
          ]),
        ),
        leverGap: {
          ...authoredLimit("m", "The safety pin lies between handle and lever."),
          minimum: "pinDiameter",
        },
        hornHeight: {
          ...authoredLimit("m", "The horn leaves the valve."),
          maximum: "valveHeight",
          open: "both",
        },
        cheekDepth: {
          ...authoredLimit("m", "The cheeks stand on the valve."),
          maximum: "valveDepth",
        },
      },
      constraints: [
        {
          // The head's height is the valve, the handle, the gap and the lever in one line.
          terms: { headHeight: 1, valveHeight: -1, handleThickness: -1, leverGap: -1, leverThickness: -1 },
          minimum: 0,
          reason: "The lever hinges between the cheeks.",
        },
        {
          // Half the pin is half the bar, a cheek and what stands out of it.
          terms: { pinReach: 1, barWidth: -0.5, cheekWidth: -1 },
          minimum: 0,
          reason: "The pin passes through both cheeks.",
        },
        {
          terms: { pinPull: 1, pinReach: -1, webWidth: -0.5 },
          minimum: 0,
          reason: "The drawn pin leaves the lever's web.",
        },
      ],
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
            specimen: {
              limits: {
                height: {
                  ...authoredLimit("m", "The head stands on a cylinder."),
                  minimum: "headHeight",
                },
                diameter: {
                  ...authoredLimit("m", "The valve stands on the shoulder."),
                  minimum: "valveDepth",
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
          height: difference(quantity("height"), q("headHeight")),
        },
        color: colors.cylinder,
      },
      boxPart(
        "valve",
        q("valveWidth"),
        q("valveHeight"),
        q("valveDepth"),
        colors.valve,
      ),
      boxPart("handle", q("barWidth"), q("handleThickness"), bar, colors.levers),
      boxPart("lever", q("barWidth"), q("leverThickness"), bar, colors.levers),
      boxPart(
        "web",
        q("webWidth"),
        difference(q("leverGap"), q("pinDiameter")),
        q("webDepth"),
        colors.levers,
      ),
      ...(["cheekLeft", "cheekRight"] as const).map((id) =>
        boxPart<Dimension>(
          id,
          q("cheekWidth"),
          difference(q("headHeight"), q("valveHeight")),
          q("cheekDepth"),
          colors.valve,
        ),
      ),
      {
        id: "pin",
        shape: {
          type: "strut",
          radius: pinRadius,
          from: {
            ...shoulder,
            offset: { x: scaled(-1, q("pinReach")), y: pinAt, z: pinBack },
          },
          to: {
            ...shoulder,
            offset: { x: q("pinReach"), y: pinAt, z: pinBack },
          },
        },
        color: colors.pin,
      },
      {
        id: "pinRing",
        shape: {
          type: "torus",
          radius: scaled(0.5, q("ringDiameter")),
          tube: scaled(0.5, q("ringWire")),
        },
        color: colors.pin,
      },
      {
        id: "horn",
        shape: {
          type: "strut",
          radius: scaled(0.5, q("hornDiameter")),
          from: {
            ...shoulder,
            offset: { y: q("hornHeight"), z: scaled(0.5, q("valveDepth")) },
          },
          to: { ...shoulder, offset: { y: q("hornHeight"), z: reach } },
        },
        color: colors.horn,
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
          offset: { y: q("leverGap") },
        },
        child: { part: "lever", align: { y: "min", z: "max" } },
      },
      {
        parent: {
          part: "lever",
          align: { y: "min", z: "max" },
          offset: { z: difference(pinBack, scaled(0.5, q("valveDepth"))) },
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
          offset: { x: scaled(scaled<never>(0.5, side), q("barWidth")) },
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
          offset: { x: scaled(0.5, q("ringDiameter")) },
          turn: { x: 90 },
        },
        child: { part: "pinRing" },
      },
    ],
    fits: [
      { parts: ["pin", "cheekLeft", "cheekRight"], depth: pinRadius },
      { parts: ["pin", "pinRing"], depth: scaled(0.5, q("ringWire")) },
    ],
    joints: [
      {
        id: "lever",
        kind: "hinge",
        rides: null,
        at: {
          part: "lever",
          align: { z: "max" },
          offset: { z: scaled(-0.5, q("cheekDepth")) },
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
        travel: {
          point: { part: "lever", align: { y: "min", z: "min" } },
          plane: { part: "handle", align: { y: "max" } },
        },
        carries: ["lever", "web"],
      },
      {
        id: "pin",
        kind: "slider",
        at: {
          ...shoulder,
          offset: { x: q("pinReach"), y: pinAt, z: pinBack },
        },
        travel: q("pinPull"),
        carries: ["pin", "pinRing"],
      },
    ],
    sites: touching([
      {
        // The lever's free end, pressed with it.
        id: "leverTip",
        at: {
          part: "lever",
          align: { y: "max", z: "min" },
          offset: { z: q("tipInset") },
        },
        width: q("barWidth"),
        depth: q("tipInset"),
      },
      {
        // One hand squeezes the lever to the carrying handle, the palm on the
        // lever and the fingers under the handle behind the valve.
        id: "grip",
        symmetry: "none",
        rides: null,
        at: {
          ...fingers,
          spread: { to: palm, space: "between", index: 1, count: 3 },
          facing: { out: { x: 0, y: 1, z: 0 }, along: { x: 0, y: 0, z: -1 } },
        },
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
              offset: { z: scaled(-1, q("valveDepth")) },
            },
          ],
        },
      },
      {
        id: "ring",
        symmetry: "round",
        at: { part: "pinRing", axes: "model", facing: { out: { x: 0, y: 1, z: 0 } } },
        rides: "pin",
        aperture: sum(q("ringDiameter"), q("ringWire")),
        length: sum(q("ringDiameter"), q("ringWire")),
      },
      {
        id: "nozzle",
        at: {
          part: "horn",
          align: { y: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 } },
        },
      },
    ]),
    rig: {
      couplings: [
        {
          // The lever is free once the pin's tail has left its web.
          type: "latch",
          id: "leverLock",
          locked: { of: "lever" },
          by: { of: "pin" },
          free: {
            least: sum(q("pinReach"), scaled(0.5, q("webWidth"))),
            most: q("pinPull"),
          },
        },
      ],
    },
    physics: { mass: quantity("mass"), material: "steel" },
  };
}
