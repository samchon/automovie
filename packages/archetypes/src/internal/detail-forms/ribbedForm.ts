import { AutoMovieArchetypeSketch as Sketch } from "../../models/core/AutoMovieArchetypeSketch";
import { scaled } from "../authored-measures/scaled";
import type { IDetailForm } from "./IDetailForm";
import { straightSpine } from "./straightSpine";

/**
 * A form about local Y with equal ribs or flutes round it, such as the grip of a knob.
 *
 * @param pitch One rib and the way to the next: turns in shares of the pitch, and how far
 *   each point stands from the body, 0, to the rib, 1.
 * @param stations Shares of the length, and of the radius for the body and for the ribs.
 */
export function ribbedForm(
  count: number,
  pitch: readonly (readonly [turn: number, rib: number])[],
  stations: readonly (readonly [at: number, body: number, rib: number])[],
): IDetailForm.Dress {
  const points = Array.from({ length: count }, (_, k) =>
    pitch.map(([turn, rib]) => ({ angle: (360 * (k + turn)) / count, rib }))).flat();
  return <D extends string>(cell: IDetailForm.ICell<D>) => {
    const { bore, size: { x } } = cell;
    return Sketch.sweep<D>({
      correspondence: "parameter",
      spine: straightSpine(cell, "y").spine,
      stations: stations.map(([at, body, raised]) => ({
        at,
        section: {
          type: "polygon",
          points: points.map(({ angle, rib }) => {
            const reach = scaled(0.5 * (body + (raised - body) * rib), x);
            return {
              x: { operator: "*", left: { function: "cos", of: angle }, right: reach },
              y: { operator: "*", left: { function: "sin", of: angle }, right: reach },
            };
          }),
        },
        ...(bore === undefined ? {} : {
          holes: [{
            type: "superellipse",
            right: bore,
            up: bore,
            left: bore,
            down: bore,
            exponents: { upperRight: 2, upperLeft: 2, lowerLeft: 2, lowerRight: 2 },
          }],
        }),
      })),
    });
  };
}
