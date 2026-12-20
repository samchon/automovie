import { AutoMovieArchetypeCanoePaddle } from "../../models/vehicles/water/AutoMovieArchetypeCanoePaddle";
import { AutoMovieArchetypeDoubleScull } from "../../models/vehicles/water/AutoMovieArchetypeDoubleScull";
import { AutoMovieArchetypeKayakPaddle } from "../../models/vehicles/water/AutoMovieArchetypeKayakPaddle";
import type { IArchetypeCase } from "./IArchetypeCase";
import type { IArchetypePromise } from "./IArchetypePromise";

const IN: number = 0.0254;

/** What follows `;` in a name whose bound stands in for a construction estimate. */
const ESTIMATE: string = "is a construction estimate no source states";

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
    create: () => AutoMovieArchetypeKayakPaddle.create({ location: { file: "src/executable/cases/paddleCases.ts", line: 35, column: 19 },  length: 2.4 }, 1),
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
        name: `the left hand holds the shaft between the middle and the left tip; how far out ${ESTIMATE}`,
        read: { type: "distance", from: { at: {} }, to: { site: "leftGrip" }, along: "x" },
        least: 0,
        most: { read: { type: "distance", from: { at: {} }, to: { site: "leftTip" }, along: "x" } },
      },
      {
        name: "the right hand holds the mirror place on the other side",
        read: { type: "distance", from: { at: {} }, to: { site: "rightGrip" }, along: "x" },
        equals: {
          read: { type: "distance", from: { at: {} }, to: { site: "leftGrip" }, along: "x" },
          times: -1,
        },
        within: 1e-9,
      },
    ],
  },
  "canoe-paddle-56-in": {
    create: () => AutoMovieArchetypeCanoePaddle.create({ location: { file: "src/executable/cases/paddleCases.ts", line: 66, column: 19 }, }),
    promises: [
      stands("the blade tip ends the 56 in paddle", "bladeTip", "x", -28 * IN),
      {
        name: "the blade tip faces away from the shaft",
        read: {
          type: "angle",
          from: { site: "bladeTip", axis: "y" },
          to: "x",
        },
        equals: 180,
        within: 1e-6,
      },
      {
        name: `the blade tip is narrower than the blade; its share ${ESTIMATE}`,
        read: { type: "size", site: "bladeTip", of: "width" },
        least: 0,
        most: { read: { type: "dimension", id: "bladeWidth" } },
      },
      {
        name: `the lower hand holds the shaft above the blade's shoulder; how far ${ESTIMATE}`,
        read: {
          type: "distance",
          from: { parts: ["shaft"], align: { x: "min" } },
          to: { site: "shaftGrip" },
          along: "x",
        },
        least: 0,
        most: { read: { type: "extent", parts: ["shaft"], along: "x" } },
      },
      {
        name: "the T-grip crosses the top, its round flush with the paddle's end",
        read: { type: "distance", from: { at: {} }, to: { site: "topGrip" }, along: "x" },
        equals: {
          read: { type: "dimension", id: "length" },
          times: 0.5,
          plus: { read: { type: "size", site: "topGrip", of: "aperture" }, times: -0.5 },
        },
        within: 1e-9,
      },
      {
        name: "the T-grip's thumb side lies across the shaft",
        read: {
          type: "angle",
          from: { site: "topGrip", axis: "x" },
          to: "z",
        },
        equals: 0,
        within: 1e-6,
      },
      {
        name: "the T-grip's hold runs the whole bar across the shaft",
        read: { type: "size", site: "topGrip", of: "length" },
        equals: { read: { type: "extent", parts: ["top-grip"], along: "z" } },
        within: 1e-9,
      },
    ],
  },
  "double-scull-fixed-shell": {
    create: () => AutoMovieArchetypeDoubleScull.create({ location: { file: "src/executable/cases/paddleCases.ts", line: 125, column: 19 }, }),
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
    ],
  },
};
