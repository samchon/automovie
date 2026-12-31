import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { DOUBLE_SCULL_BANDS } from "../../internal/watercraft-geometry/DOUBLE_SCULL_BANDS";
import { AutoMovieArchetypeCanoePaddle } from "../../templates/vehicles/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDoubleScull } from "../../templates/vehicles/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayakPaddle } from "../../templates/vehicles/AutoMovieArchetypeKayakPaddle";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";
import { faultyCases } from "./internal/faultyCases";
import { asPartCase } from "./internal/asPartCase";

const IN: number = AutoMovieArchetypeUnits.INCH;

const SCULL: AutoMovieArchetypeDoubleScull.IPartParams = {
};

const KAYAK_PADDLE: AutoMovieArchetypeKayakPaddle.IPartParams = {
};

const CANOE_PADDLE: AutoMovieArchetypeCanoePaddle.IPartParams = {
};

/** What follows `;` in a name whose bound stands in for an authored size. */
const ESTIMATE: string = "is authored";

/** A site stands this far from the model's origin along `x` or `z`. */
function stands(
  name: string,
  site: string,
  along: "x" | "z",
  equals: number,
): IArchetypePromise {
  return {
    name,
    read: {
      type: "distance",
      from: { at: {} },
      to: { site },
      along,
    },
    equals,
    within: 1e-9,
  };
}

/** The paddle and sculls whose sites the deleted tests placed by measure. */
export const paddleCases: Readonly<Record<string, IArchetypeCase>> = {
  "kayak-paddle-2.4-m": {
    create: () => asPartCase("case", AutoMovieArchetypeKayakPaddle.part({ length: 2.4, gripSpacing: 0.54 }), { seed: 1 }),
    promises: [
      {
        name: "a blade tip ends the 2.4 m paddle at each end",
        read: {
          type: "distance",
          from: { site: "rightTip" },
          to: { site: "leftTip" },
          along: "x",
        },
        equals: 2.4,
        within: 1e-3,
      },
      {
        name: "the hands are the author's 0.54 m apart",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: 0.54,
        within: 1e-9,
      },
      stands("the left hand is half of that from the middle", "leftGrip", "x", 0.27),
    ],
  },
  "canoe-paddle-56-in": {
    create: () => AutoMovieArchetypeCanoePaddle.part({ gripSetback: 0.24 }),
    promises: [
      stands("the blade tip ends the 56 in paddle", "tip", "x", -28 * IN),
      {
        name: "the blade tip faces away from the shaft",
        read: {
          type: "angle",
          from: { site: "tip", axis: "y" },
          to: "x",
        },
        equals: 180,
        within: 1e-6,
      },
      {
        name: `the blade tip is narrower than the blade; its share ${ESTIMATE}`,
        read: { type: "size", site: "tip", of: "width" },
        least: 0,
        most: { read: { type: "dimension", id: "bladeWidth" } },
      },
      {
        name: "the lower hand holds the shaft the author's 0.24 m above the blade's shoulder",
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { x: "min" } },
          to: { site: "shaftGrip" },
          along: "x",
        },
        equals: 0.24,
        within: 1e-9,
      },
      {
        name: "the T-grip crosses the top, its round flush with the paddle's end",
        read: { type: "distance", from: { at: {} }, to: { site: "grip" }, along: "x" },
        equals: {
          read: { type: "dimension", id: "length" },
          times: 0.5,
          plus: { read: { type: "size", site: "grip", of: "aperture" }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "the T-grip's thumb side lies across the shaft",
        read: {
          type: "angle",
          from: { site: "grip", axis: "x" },
          to: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the T-grip's hold runs the whole bar across the shaft",
        read: { type: "size", site: "grip", of: "length" },
        equals: { read: { type: "extent", parts: ["top-grip"], along: "z" } },
        within: 1e-9,
      },
    ],
  },
  "kayak-paddle-feathered": {
    create: () => AutoMovieArchetypeKayakPaddle.part({ ...KAYAK_PADDLE, length: 2.3 }),
    state: { feather: 90 },
    promises: [
      {
        name: "the right blade stands square to the left one",
        read: { type: "angle", from: { site: "leftTip", axis: "x" }, to: { site: "rightTip", axis: "x" } },
        equals: 90,
        within: 1e-6,
      },
      stands("the feathered tip still ends the paddle", "rightTip", "x", -1.15),
    ],
  },
  "kayak-paddle-of-a-child": {
    create: () => AutoMovieArchetypeKayakPaddle.part({ ...KAYAK_PADDLE, length: 1.8, bladeLength: 0.38, bladeWidth: 0.13, gripSpacing: 0.4, gripLength: 0.11, shaftDiameter: 0.024, mass: 0.75 }),
    promises: [
      {
        name: "the hands are the author's 0.4 m apart",
        read: { type: "distance", from: { site: "rightGrip" }, to: { site: "leftGrip" }, along: "x" },
        equals: 0.4,
        within: 1e-9,
      },
      {
        name: "a hand may take the shaft anywhere from the ferrule to the blade",
        read: { type: "size", site: "leftShaftGrip", of: "length" },
        equals: {
          read: { type: "extent", parts: ["left-shaft"], along: "x" },
          plus: { read: { type: "dimension", id: "ferruleLength" }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "each hand closes round the author's shaft",
        read: { type: "size", site: "rightGrip", of: "aperture" },
        equals: 0.024,
        within: 1e-9,
      },
    ],
  },
  "canoe-paddle-of-its-authors-sizes": {
    create: () => AutoMovieArchetypeCanoePaddle.part({ ...CANOE_PADDLE, length: 1.6, bladeLength: 0.56, bladeWidth: 0.15, gripSetback: 0.2, topGripLength: 0.09, mass: 0.6 }),
    promises: [
      stands("the blade tip ends the author's paddle", "tip", "x", -0.8),
      {
        name: "a hand may take the shaft anywhere along it",
        read: { type: "size", site: "shaft", of: "length" },
        equals: { read: { type: "extent", parts: ["shaft"], along: "x" } },
        within: 1e-9,
      },
      {
        name: "the T-grip runs the author's length across the shaft",
        read: { type: "extent", parts: ["top-grip"], along: "z" },
        equals: 0.09,
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change) => AutoMovieArchetypeKayakPaddle.part({ ...KAYAK_PADDLE, length: 2.3, ...change }), {
    "kayak-paddle-with-hands-on-its-blades": [
      { gripSpacing: 1.3 },
      "Both hands hold the shaft between the blades.",
    ],
    "kayak-paddle-with-hands-on-its-ferrule": [
      { gripSpacing: 0.2 },
      "Each hand holds its own half of the shaft beside the ferrule.",
    ],
  }),
  ...faultyCases((change) => AutoMovieArchetypeCanoePaddle.part({ ...CANOE_PADDLE, ...change }), {
    "canoe-paddle-with-a-hand-on-its-blade": [
      { gripSetback: 0.05 },
      "The lower hand holds the shaft above the blade.",
    ],
  }),
  "double-scull-fixed-shell": {
    create: () => AutoMovieArchetypeDoubleScull.part({ }),
    promises: [
      {
        name: `the bow seat is ahead of amidships, inside the hull; its station ${ESTIMATE}`,
        read: { type: "distance", from: { at: {} }, to: { site: "bowSlide" }, along: "z" },
        least: 0,
        most: { read: { type: "dimension", id: "length" }, times: 0.5 },
      },
      ...(["bow", "stroke"] as const).map(
        (station): IArchetypePromise => ({
          name: `the ${station} slide stands at the catch under the middle of the seat it carries`,
          read: {
            type: "distance",
            from: { parts: [`${station}-seat`], align: { z: "center" } },
            to: { site: `${station}Slide` },
            along: "z",
          },
          equals: 0,
          within: 1e-9,
        }),
      ),
      {
        name: `the stroke seat is behind amidships, inside the hull; its station ${ESTIMATE}`,
        read: { type: "distance", from: { at: {} }, to: { site: "strokeSlide" }, along: "z" },
        least: { read: { type: "dimension", id: "length" }, times: -0.5 },
        most: 0,
      },
      ...(["bow", "stroke"] as const).flatMap((station): IArchetypePromise[] => [
        {
          name: `the ${station}'s left handle rests clear over the right one`,
          read: {
            type: "gap",
            from: [`${station}Left-grip`, `${station}Left-shaft`],
            to: [`${station}Right-grip`, `${station}Right-shaft`],
          },
          least: 0.004,
        },
        {
          name: `the ${station}'s footplates stand inside the hull`,
          read: {
            type: "gap",
            from: [`${station}Left-footplate`, `${station}Right-footplate`],
            to: ["shell"],
          },
          least: 0.002,
        },
        {
          name: `the ${station}'s heels rest the authored 0.18 m under the seat`,
          read: {
            type: "distance",
            // Half the plate's depth down its face from its middle.
            from: { site: `${station}LeftFoot`, offset: { x: -0.13 } },
            to: { site: `${station}Seat` },
            along: "y",
          },
          equals: 0.18,
          within: 1e-6,
        },
      ]),
      {
        name: "the shell and four sculls weigh the whole",
        read: { type: "dimension", id: "mass" },
        equals: { read: { type: "dimension", id: "hullMass" }, plus: 4 * DOUBLE_SCULL_BANDS.oarMass.value },
        within: 1e-9,
      },
    ],
  },
  "double-scull-of-its-authors-sizes": {
    create: () => AutoMovieArchetypeDoubleScull.part({ ...SCULL, length: 8.6, beam: 0.36, mass: 40, seatHeight: 0.18, slideTravel: 0.6, oarLength: 2.7, bladeWidth: 0.2 }),
    state: { bowSlide: 0.6, bowRightSweep: 40, bowRightDip: 6, bowRightFeather: 90 },
    promises: [
      {
        name: "the author's whole weight leaves the shell what the sculls do not weigh",
        read: { type: "dimension", id: "hullMass" },
        equals: 40 - 4 * DOUBLE_SCULL_BANDS.oarMass.value,
        within: 1e-9,
      },
      {
        name: "the bow seat moves its full 600 mm while the stroke seat stays at the catch",
        read: { type: "distance", from: { site: "strokeSeat" }, to: { site: "bowSeat" }, along: "z" },
        equals: 2.39,
        within: 1e-9,
      },
      {
        name: "the stroke seat stays aft of amidships at the front edge of its pan",
        read: { type: "distance", from: { at: {} }, to: { site: "strokeSeat" }, along: "z" },
        equals: -1.08,
        within: 1e-9,
      },
      {
        name: "the stroke footplates remain clear of the narrower hull",
        read: { type: "gap", from: ["strokeLeft-footplate", "strokeRight-footplate"], to: ["shell"] },
        least: 0.002,
      },
      {
        name: "the bow seat ends its slide before the deck",
        read: { type: "gap", from: ["bow-seat"], to: ["deck-fore"] },
        least: 0.1,
      },
      {
        name: "the raised scull lies between the horns of its lock",
        read: { type: "gap", from: ["bowRight-shaft"], to: ["lock-bowRight-horn-0", "lock-bowRight-horn-1"] },
        least: 0.003,
      },
    ],
  },
  "double-scull-own-build": {
    create: () => AutoMovieArchetypeDoubleScull.part({ ...SCULL, build: { cockpit: 0.25, fin: 0.004, section: { rim: 1.2, flat: 0.6, inner: 0.9 } } }),
    promises: [
      { name: "the fin is as thick as its author says", read: { type: "extent", parts: ["fin"], along: "x" }, equals: 0.004, within: 1e-9 },
      {
        name: "the gunwales flare out by the author's share",
        read: { type: "extent", parts: ["shell"], along: "x" },
        equals: { read: { type: "dimension", id: "beam" }, times: 1.2 },
        within: 1e-9,
      },
    ],
  },
  ...faultyCases((change) => AutoMovieArchetypeDoubleScull.part({ ...SCULL, ...change }), {
    "double-scull-handles-through-each-other": [
      { handleStep: 0.03 },
      "Left-",
    ],
    "double-scull-shaft-into-gunwale-when-raised": [
      { oarRaise: 22 },
      "bowRightDip",
    ],
    "double-scull-seats-sliding-into-the-next-feet": [
      { strokeAstern: 0.3 },
      "The stroke's seat stops short of the bow's footplates.",
    ],
    "double-scull-lighter-than-its-sculls": [
      { mass: 5 },
      "The shell weighs something beside its sculls.",
    ],
  }),
};
