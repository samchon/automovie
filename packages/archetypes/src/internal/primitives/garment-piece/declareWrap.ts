import type { IAutoMovieGarmentDeclaration } from "@automovie/interface";

import type { AutoMovieArchetypeGarmentPiece } from "../../../primitives/garment/AutoMovieArchetypeGarmentPiece";
import { AutoMovieArchetypeGarmentClosure } from "../../../primitives/garment/AutoMovieArchetypeGarmentClosure";
import { AutoMovieArchetypeGarmentSeam } from "../../../primitives/garment/AutoMovieArchetypeGarmentSeam";
import { garmentCount } from "./garmentCount";
import { garmentLimits } from "./garmentLimits";
import { AutoMovieArchetypeGarmentBand } from "../../../primitives/garment/AutoMovieArchetypeGarmentBand";

/** Repeated courses around a named ring with optional tie or button closure. */
export function declareWrap(params: AutoMovieArchetypeGarmentPiece.IWrap): AutoMovieArchetypeGarmentPiece.IBlock {
  const {
    id,
    width,
    length,
    overlap,
    courses,
    origin,
    ring,
    fastening,
    button,
    grain = { x: 1, y: 0 },
    ...cloth
  } = params;
  const height: string = `${id}.height`;
  const lap: string = `${id}.overlap`;
  const middle: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [height]: 0.5 } };
  const inset: IAutoMovieGarmentDeclaration.Coordinate = { at: 0, plus: { [lap]: 0.5 } };
  const bands = garmentCount(`${id}.courses`, courses, 1);
  const panel = `${id}.{i}`;
  const band = AutoMovieArchetypeGarmentBand.strip({
    ...cloth,
    id: panel,
    width: length,
    length: width,
    grain,
    placement: {
      around: ring,
      translation: origin,
      pivot: { x: 0, y: { at: 0, plus: { [height]: "-{i}" } } },
    },
    free: { left: `${id}.start`, right: `${id}.end` },
  });
  const pair: IAutoMovieGarmentDeclaration.IClosure = {
    id: `${panel}.${fastening}`,
    left: { panel, point: { x: inset, y: middle } },
    right: { panel, point: { x: { at: length, plus: { [lap]: -0.5 } }, y: middle } },
  };
  const fastener: AutoMovieArchetypeGarmentPiece.IPart = fastening === undefined
    ? {}
    : fastening === "tie"
    ? AutoMovieArchetypeGarmentClosure.tie(pair)
    : AutoMovieArchetypeGarmentClosure.button({
        ...pair,
        body: button,
        at: {
          type: "line",
          piece: panel,
          points: [
            { x: inset, y: 0 },
            { x: inset, y: width },
          ],
        },
      });
  return {
    figures: [
      { id: height, value: width },
      ...(fastening === undefined ? [] : [{ id: lap, value: overlap }]),
    ],
    pieces: [],
    ports: {},
    groups: [{
      count: bands.count,
      index: "i",
      each: {
        pieces: band.pieces,
        closures: fastener.closures,
        sites: fastener.sites,
        solids: fastener.solids,
        ports: {
          "start.{i}": band.ports.left!,
          "end.{i}": band.ports.right!,
        },
      },
      atFirst: {
        openings: { [panel]: { bottom: `${id}.bottom` } },
        ports: { bottom: band.ports.bottom! },
      },
      afterFirst: {
        seams: AutoMovieArchetypeGarmentSeam.sew({
          id: panel,
          a: `${id}.{i.previous}`,
          b: panel,
          runs: ["top"],
          others: ["bottom"],
        }).seams!,
      },
      atLast: {
        openings: { [panel]: { top: `${id}.top` } },
        ports: { top: band.ports.top! },
      },
    }],
    limits: [
      ...garmentLimits(id, params, ["width", "length"], {
        above: 0,
        reason: "a course has positive dimensions",
      }),
      {
        path: `${id}.allowance`,
        value: cloth.allowance,
        minimum: 0,
        reason: "the cut encloses the course",
      },
      bands.limit,
      ...(fastening === undefined
        ? []
        : [{
            path: `${id}.overlap`,
            value: overlap,
            minimum: 0,
            below: length,
            reason: "the lap leaves length to wrap",
          }]),
    ],
  };
}
