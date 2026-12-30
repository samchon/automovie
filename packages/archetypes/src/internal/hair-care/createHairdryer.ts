import type { IAutoMovieModelDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeHairCare } from "../../models/props/household/AutoMovieArchetypeHairCare";
import { authoredLimits } from "../authored-measures/authoredLimits";
import { chamferedSection } from "../authored-measures/chamferedSection";
import { larger } from "../authored-measures/larger";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { HAIRDRYER_BUILD } from "./HAIRDRYER_BUILD";
import { HAIR_CARE_COLORS } from "./HAIR_CARE_COLORS";
import { HAIR_CARE_UNITS } from "./HAIR_CARE_UNITS";

/**
 * A pistol-grip dryer standing on its handle, its nozzle toward `+Z`: an open
 * housing round the motor, with a grille over the intake at the back.
 */
export function createHairdryer(
  params: AutoMovieArchetypeHairCare.IDryerParams,
  seed?: number,
): IAutoMovieModelDeclaration<Affordance, Dimension> {
  const { kind: _kind, location, id, build, colors: chosen, ...fixed } = params;
  const form = { ...HAIRDRYER_BUILD, ...build };
  const colors = { ...HAIR_CARE_COLORS.hairdryer, ...chosen };
  const bodyRadius = scaled(0.5, quantity<Dimension>("bodyDiameter"));
  const bodyLength = quantity<Dimension>("bodyLength");
  const nozzleRadius = scaled(0.5, quantity<Dimension>("nozzleDiameter"));
  const nozzleLength = quantity<Dimension>("nozzleLength");
  const handleLength = quantity<Dimension>("handleLength");
  const handleWidth = quantity<Dimension>("handleWidth");
  const handleDepth = quantity<Dimension>("handleDepth");
  const axis = sum<Dimension>(handleLength, bodyRadius);
  const back = quantity<Dimension>("handleSetback");
  const front = sum<Dimension>(back, scaled(0.5, handleDepth));
  const switchHeight = scaled(form.switchPlace, handleLength);
  const grille = scaled(form.grilleBack, bodyLength);
  const section = (y: IAutoMovieModelDeclaration.IBind<number, Dimension>) =>
    chamferedSection<Dimension>(
      "xz",
      y,
      scaled(0.5, handleWidth),
      scaled(0.5, handleDepth),
      scaled(form.corner, handleWidth),
      { x: 0, other: back },
    );
  return {
    type: "model",
    location,
    id: id ?? "hairCare",
    name: "hairdryer",
    draw: {
      family: "hairCare",
      units: HAIR_CARE_UNITS,
      seed,
      fixed,
      // Estimates, which stand until the author states the sizes.
      laws: {
        handleSetback: scaled(0.3, bodyLength),
        motorMass: scaled(0.35, quantity<Dimension>("mass")),
      },
      limits: authoredLimits<Dimension>(HAIR_CARE_UNITS, {
        handleSetback: "The handle stands before the intake.",
        motorMass: "The motor has a positive mass.",
      }),
      choices: {
        kind: {
          value: "hairdryer",
          options: {
            hairbrush: {},
            hairdryer: {
              limits: authoredLimits(HAIR_CARE_UNITS, {
                bodyDiameter: "The motor housing is a positive diameter.",
                bodyLength: "The housing has a positive length.",
                nozzleDiameter: "The nozzle is a positive diameter.",
                nozzleLength: "The nozzle has a positive length.",
                handleLength: "The handle reaches down to the floor.",
                handleWidth: "The handle has a positive width.",
                handleDepth: "The handle has a positive depth.",
                switchTravel: "The switch slides a positive distance.",
                mass: "The dryer has a positive mass.",
              }),
            },
          },
        },
      },
      constraints: [
        {
          terms: {
            handleSetback: 1,
            bodyLength: scaled<never>(-1, form.shoulder),
            handleDepth: -0.5,
          },
          minimum: 0,
          reason: "The handle stands under the full round of the housing.",
        },
        {
          terms: {
            bodyLength: form.narrowing,
            handleSetback: -1,
            handleDepth: -0.5,
          },
          minimum: 0,
          reason: "The handle stands behind the housing's narrowing.",
        },
        {
          terms: { mass: 1, motorMass: -1 },
          minimum: 0,
          reason: "The motor is a part of the dryer's mass.",
        },
      ],
    },
    relations: [{ type: "apart", things: ["powerSwitch"], from: ["housing"] }],
    fits: [
      {
        parts: ["grilleSpoke", "grilleRing", "motor", "housing"],
        depth: larger(
          scaled(form.spokeWire, bodyRadius),
          scaled(form.grilleWire, bodyRadius),
        ),
      },
      { parts: ["housing", "handle"], depth: scaled(form.root, bodyRadius) },
    ],
    parts: [
      {
        id: "housing",
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: scaled(form.intake, bodyRadius),
              inner: scaled(form.intakeBore, bodyRadius),
            },
            {
              y: scaled(form.shoulder, bodyLength),
              outer: bodyRadius,
              inner: scaled(form.bore, bodyRadius),
            },
            {
              y: scaled(form.narrowing, bodyLength),
              outer: bodyRadius,
              inner: scaled(form.bore, bodyRadius),
            },
            {
              y: bodyLength,
              outer: nozzleRadius,
              inner: scaled(form.nozzleBore, nozzleRadius),
            },
          ],
        },
        color: colors.body,
        surface: "plastic",
      },
      {
        id: "nozzle",
        shape: {
          type: "tube",
          stations: [
            {
              y: 0,
              outer: nozzleRadius,
              inner: scaled(form.nozzleBore, nozzleRadius),
            },
            {
              y: nozzleLength,
              outer: scaled(form.tip, nozzleRadius),
              inner: scaled(form.tipBore, nozzleRadius),
            },
          ],
        },
        color: colors.dark,
        surface: "plastic",
      },
      {
        id: "motor",
        shape: {
          type: "strut",
          radius: scaled(form.motor, bodyRadius),
          from: { part: "housing", align: { y: "min" }, offset: { y: grille } },
          to: {
            part: "housing",
            align: { y: "min" },
            offset: { y: scaled(form.motorEnd, bodyLength) },
          },
        },

        color: colors.dark,
        surface: "steel",
      },
      {
        id: "grilleRing",
        shape: {
          type: "torus",
          radius: scaled(form.grilleRing, bodyRadius),
          tube: scaled(form.grilleWire, bodyRadius),
          sides: 6,
        },
        color: colors.dark,
        surface: "steel",
      },
      {
        id: "grilleSpoke",
        shape: {
          type: "strut",
          radius: scaled(form.spokeWire, bodyRadius),
          from: { part: null },
          to: {
            part: null,
            offset: { x: scaled(form.grilleReach, bodyRadius) },
          },
        },
        color: colors.dark,
        surface: "steel",
      },
      {
        id: "handle",
        shape: {
          type: "loft",
          outer: [
            section(0),
            section(sum<Dimension>(handleLength, scaled(form.root, bodyRadius))),
          ],
        },
        color: colors.body,
        surface: "plastic",
      },
      {
        id: "powerSwitch",
        shape: {
          type: "box",
          width: scaled(form.switchWidth, handleWidth),
          height: scaled(form.switchHeight, handleLength),
          depth: scaled(form.switchDepth, handleDepth),
        },
        color: colors.switch,
        surface: "plastic",
      },
    ],
    repeats: [
      {
        parts: ["grilleSpoke"],
        at: { part: "housing", align: { y: "min" }, offset: { y: grille } },
        course: { type: "circle" },
        count: form.spokes,
      },
    ],
    connections: [
      {
        parent: { part: null, offset: { y: axis }, turn: { x: 90 } },
        child: { part: "housing", align: { y: "min" } },
      },
      {
        parent: { part: "housing", align: { y: "max" } },
        child: { part: "nozzle", align: { y: "min" } },
      },
      {
        parent: { part: "housing", align: { y: "min" }, offset: { y: grille } },
        child: { part: "grilleRing" },
      },
      {
        parent: { part: null, offset: { y: switchHeight, z: front } },
        child: { part: "powerSwitch", align: { z: "min" } },
      },
    ],
    joints: [
      {
        id: "powerSwitch",
        kind: "slider",
        at: {
          part: "powerSwitch",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity<Dimension>("switchTravel"),
        carries: ["powerSwitch"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "powerSwitchPush",
        at: {
          part: "powerSwitch",
          align: { z: "max" },
          axes: "model",
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        width: scaled(form.switchHeight, handleLength),
        depth: scaled(form.switchWidth, handleWidth),
      },
      {
        id: "grip",
        symmetry: "none",
        at: {
          part: null,
          offset: { y: scaled(0.5, handleLength), z: back },
          facing: { out: { x: 0, y: 0, z: -1 }, along: { x: 0, y: 1, z: 0 } },
        },
        aperture: handleDepth,
        length: handleLength,
      },
      {
        id: "nozzle",
        at: { part: "nozzle", align: { y: "max" } },
        width: scaled(scaled<never>(2, form.tipBore), nozzleRadius),
        depth: scaled(scaled<never>(2, form.tipBore), nozzleRadius),
      },
      {
        id: "cordTail",
        at: {
          part: null,
          offset: { z: back },
          facing: { out: { x: 0, y: -1, z: 0 }, along: { x: 1, y: 0, z: 0 } },
        },
      },
    ]),
    physics: {
      mass: quantity<Dimension>("mass"),
      shares: [{ parts: ["motor"], mass: quantity<Dimension>("motorMass") }],
      material: "plastic",
      rests: "plastic",
    },
  };
}
type Dimension = AutoMovieArchetypeHairCare.Dimension;

type Affordance = AutoMovieArchetypeHairCare.Affordance;
