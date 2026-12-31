import type {
  IAutoMovieModelDeclaration,
  IAutoMovieModelShapeStrut,
} from "@automovie/interface";

import type { AutoMovieArchetypeLantern } from "../../models/props/equipment/AutoMovieArchetypeLantern";
import { authoredLimit } from "../authored-measures/authoredLimit";
import { difference } from "../authored-measures/difference";
import { foreignSizes } from "../authored-measures/foreignSizes";
import { limitWithin } from "../authored-measures/limitWithin";
import { quantity } from "../authored-measures/quantity";
import { scaled } from "../authored-measures/scaled";
import { specimenChoice } from "../authored-measures/specimenChoice";
import { sum } from "../authored-measures/sum";
import { touching } from "../contact-surfaces/touching";
import { placeAt } from "../device-parts/placeAt";
import { roundPart } from "../device-parts/roundPart";
import { LANTERN_BANDS } from "../production-gear/LANTERN_BANDS";
import { LIGHT_COLORS } from "./LIGHT_COLORS";
import { LIGHT_UNITS } from "./LIGHT_UNITS";
import { shadeWall } from "./shadeWall";

/**
 * A hurricane lantern standing on its fount, its flame in a hollow glass globe
 * between two air tubes and its bail raised along X, hinged at the fount's rim.
 *
 * The tubes rise from the fount to a ring round the cap. The globe lifts by a
 * wire at its foot and takes the cap up through the ring, as the dome of
 * Dietz's lantern rises with its globe.
 *
 * @reference [F. Dietz, US patent 373,056](https://patents.google.com/patent/US373056):
 *   a globe lifter that moves dome, globe and bottom plate together.
 */
export function createLanternArchetype(
  params: AutoMovieArchetypeLantern.IParams,
  seed?: number,
): IAutoMovieModelDeclaration<AutoMovieArchetypeLantern.Affordance, Dimension> {
  const colors: Readonly<Record<AutoMovieArchetypeLantern.Colored, string>> = {
    ...LIGHT_COLORS.lantern,
    ...params.colors,
  };
  const { opacity = OPACITY, ...sizes } = params;
  const wire: Bind = quantity("wire");
  const wireRadius: Bind = scaled(0.5, wire);
  const tube: Bind = quantity("tube");
  const tubeRadius: Bind = scaled(0.5, tube);
  const crown: Bind = scaled(0.5, quantity("crown"));
  // A tube stands midway between the globe or the cap and the bail's side.
  const tubeAt: Bind = scaled(
    0.25,
    difference(
      sum(
        { operator: "max", left: quantity("shade"), right: quantity("crown") },
        quantity("base"),
      ),
      wire,
    ),
  );
  // The ring lies round the middle of the cap.
  const ring: Bind = scaled(
    0.5,
    sum(quantity("overall"), sum(quantity("fount"), quantity("height"))),
  );
  const airTube = (
    side: "Left" | "Right",
  ): IAutoMovieModelDeclaration<
    AutoMovieArchetypeLantern.Affordance,
    Dimension
  >["parts"] => {
    const sign: number = side === "Left" ? 1 : -1;
    const x: Bind = scaled(sign, tubeAt);
    return [
      {
        id: `tube${side}`,
        shape: {
          type: "strut",
          radius: tubeRadius,
          from: { part: null, offset: { x, y: quantity("fount") } },
          to: { part: null, offset: { x, y: sum(ring, tubeRadius) } },
        },
        color: colors.tin,
      },
      {
        id: `elbow${side}`,
        shape: {
          type: "strut",
          radius: tubeRadius,
          from: { part: null, offset: { x, y: ring } },
          to: {
            part: null,
            offset: {
              // The middle of the collar's wall, which is half a tube thick.
              x: scaled(sign, sum(crown, scaled(0.25, tube))),
              y: ring,
            },
          },
        },
        color: colors.tin,
      },
    ];
  };
  const lid = { part: "fount", align: { y: "max" } } as const;
  // The bail is held at its middle, the frame kept square to the model.
  const hold = {
    part: "bail",
    axes: "model",
    facing: { out: { x: 0, y: 1, z: 0 } },
  } as const;
  // The raised height is read at the top of the wire. A side wire rises from
  // the fount's rim to it.
  const wireOf = (
    x: "min" | "max",
  ): Pick<
    IAutoMovieModelDeclaration.IBind<IAutoMovieModelShapeStrut, Dimension>,
    "from" | "to"
  > => ({
    from: { part: "fount", align: { x, y: "max" } },
    to: {
      part: "fount",
      align: { x, y: "min" },
      axes: "model",
      offset: { y: difference(quantity("bail"), wireRadius) },
    },
  });
  return {
    type: "model",
    location: params.location,
    id: params.id ?? "light",
    name: "lantern",
    draw: {
      family: "light",
      units: LIGHT_UNITS,
      seed,
      fixed: {
        ...sizes,
        tube: params.tube ?? TUBE,
        lift: params.lift ?? LIFT,
      },
      limits: {
        tube: authoredLimit("m", "The air tubes have a diameter."),
        lift: authoredLimit("m", "The globe rises off the burner."),
        fount: limitWithin(
          "m",
          "overall",
          "Fount height fits beneath the lantern globe and cap.",
        ),
        wire: limitWithin(
          "m",
          "bail",
          "Bail wire diameter fits within the raised bail height.",
        ),
      },
      // The rows that divide one of its own lengths or a wall's width. What must
      // keep clear of another part stands in the relations.
      constraints: [
        {
          terms: { overall: 1, fount: -1, height: -1 },
          minimum: 0,
          reason: "The fount and globe fit within the overall lantern height.",
        },
        {
          terms: { overall: 1, fount: -1, height: -1, tube: -1, lift: -2 },
          minimum: 0,
          reason: "The lifted cap stays in the ring of the air tubes.",
        },
        {
          terms: { shade: 1, wall: -2 },
          minimum: 0,
          reason: "The globe is hollow at its foot.",
        },
        {
          terms: { crown: 1, wall: -2 },
          minimum: 0,
          reason: "The globe is hollow at its top.",
        },
      ],
      choices: {
        size: specimenChoice<Dimension>(
          params.size,
          LANTERN_BANDS,
          LIGHT_UNITS,
        ),
        parts: foreignSizes(LIGHT_UNITS, [
          "overall", "bail", "base", "height", "shade", "crown", "wall",
          "fount", "wire", "tube", "lift", "mass",
        ]),
      },
    },
    parts: [
      {
        id: "fount",
        shape: {
          type: "strut",
          radius: scaled(0.5, quantity("base")),
          from: { part: null },
          to: { part: null, offset: { y: quantity("fount") } },
        },
        color: colors.tin,
      },
      {
        id: "globe",
        shape: shadeWall<Dimension>(
          scaled(0.5, quantity("shade")),
          scaled(0.5, quantity("crown")),
          quantity("height"),
          quantity("wall"),
        ),
        color: colors.glass,
        // Blended glass swatch so a staged emitter stays visible inside the globe.
        opacity,
      },
      {
        id: "cap",
        shape: {
          type: "strut",
          radius: crown,
          from: { part: "globe", align: { y: "max" } },
          to: { part: null, offset: { y: quantity("overall") } },
        },
        color: colors.tin,
      },
      roundPart<Dimension>(
        "collar",
        sum(crown, tubeRadius),
        tube,
        colors.tin,
        crown,
      ),
      ...airTube("Left"),
      ...airTube("Right"),
      {
        // The wire under the globe's foot that a finger lifts it by.
        id: "lever",
        shape: {
          type: "strut",
          radius: wireRadius,
          from: {
            part: null,
            offset: {
              y: sum(quantity("fount"), wireRadius),
              z: scaled(0.5, quantity("shade")),
            },
          },
          to: {
            part: null,
            offset: {
              y: sum(quantity("fount"), wireRadius),
              z: scaled(0.5, quantity("base")),
            },
          },
        },
        color: colors.wire,
      },
      {
        id: "bailLeft",
        shape: { type: "strut", radius: wireRadius, ...wireOf("max") },
        color: colors.wire,
      },
      {
        id: "bailRight",
        shape: { type: "strut", radius: wireRadius, ...wireOf("min") },
        color: colors.wire,
      },
      {
        id: "bail",
        shape: {
          type: "strut",
          radius: wireRadius,
          from: { part: "bailRight", align: { y: "max" } },
          to: { part: "bailLeft", align: { y: "max" } },
        },
        color: colors.wire,
      },
    ],
    connections: [
      { parent: lid, child: { part: "globe", align: { y: "min" } } },
      placeAt<Dimension>("collar", { y: ring }, { y: "center" }),
    ],
    fits: [
      // Each air tube meets its elbow on its axis, and each elbow seats into the collar wall.
      {
        parts: ["collar", "tubeLeft", "elbowLeft", "tubeRight", "elbowRight"],
        depth: tubeRadius,
      },
      // The bail's side wires meet its crossbar on their axes.
      { parts: ["bail", "bailLeft", "bailRight"], depth: wireRadius },
    ],
    relations: [
      // Read through the whole turn of the bail and the whole lift of the globe.
      {
        type: "apart",
        things: ["bail", "bailLeft", "bailRight"],
        from: [
          "globe",
          "cap",
          "collar",
          "tubeLeft",
          "tubeRight",
          "elbowLeft",
          "elbowRight",
        ],
      },
      {
        type: "apart",
        things: ["tubeLeft", "tubeRight"],
        from: ["globe", "cap"],
      },
    ],
    joints: [
      {
        // The globe rises off the burner, its cap with it, to light the wick.
        id: "lift",
        kind: "slider",
        at: {
          part: "lever",
          align: { z: "max" },
          axes: "model",
          // A slider moves along its `+X`, here straight up.
          facing: { out: { x: 0, y: 0, z: 1 }, along: { x: 0, y: 1, z: 0 } },
        },
        travel: quantity("lift"),
        carries: ["globe", "cap", "lever"],
        rides: null,
      },
      {
        // The bail falls back until its wire lies on the floor.
        id: "bail",
        kind: "hinge",
        at: {
          ...lid,
          facing: { out: { x: -1, y: 0, z: 0 }, along: { x: 0, y: 1, z: 0 } },
          axes: "model",
        },
        travel: {
          point: { part: "bail" },
          plane: { part: null, offset: { y: wireRadius } },
        },
        carries: ["bailLeft", "bailRight", "bail"],
        rides: null,
      },
    ],
    sites: touching([
      {
        id: "grip",
        symmetry: "round",
        at: hold,
        aperture: wire,
        length: quantity("base"),
      },
      { id: "hook", at: hold },
      {
        id: "light",
        at: lid,
      },
    ]),
    physics: {
      mass: quantity("mass"),
      material: "composite",
      acoustic: "metal",
    },
  };
}
type Dimension = AutoMovieArchetypeLantern.Dimension;

type Bind = IAutoMovieModelDeclaration.IBind<number, Dimension>;

/** Estimated diameter of the air tubes of a lantern whose author states none, metres. */
const TUBE: number = 0.012;

/** Estimated opacity of the globe of a lantern whose author states none. */
const OPACITY: number = 0.15;

/** Estimated lift of the globe of a lantern whose author states none, metres. */
const LIFT: number = 0.015;
