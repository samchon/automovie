import type { IAutoMovieGarmentDeclaration as D } from "@automovie/interface";

import { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeWrap as Cover } from "../../models/garment/AutoMovieArchetypeWrap";
import { AutoMovieArchetypeGarmentClosure as C } from "../../models/garment/AutoMovieArchetypeGarmentClosure";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";
import { sewRuns } from "../garment-pattern/sewRuns";

export function declareWrap(params: Cover.IParams): G.IBlock {
  const { id, width, length, overlap, courses, origin, ring, fastening, button, grain = {
    x: 1,
    y: 0,
  }, ...cloth } = params;
  const height: string = `${id}.height`;
  const lap: string = `${id}.overlap`;
  const middle: D.Coordinate = { at: 0, plus: { [height]: 0.5 } };
  const inset: D.Coordinate = { at: 0, plus: { [lap]: 0.5 } };
  const bands = garmentCount(`${id}.courses`, courses, 1);
  const panel = `${id}.{i}`;
  const band = G.strip({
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
  const pair: D.IClosure = {
    id: `${panel}.${fastening}`,
    left: { panel, point: { x: inset, y: middle } },
    right: { panel, point: { x: { at: length, plus: { [lap]: -0.5 } }, y: middle } },
  };
  const fastener: G.IPart = fastening === undefined ? {} : fastening === "tie"
    ? C.tie(pair)
    : C.button({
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
        ports: { "start.{i}": band.ports.left!, "end.{i}": band.ports.right! },
      },
      atFirst: {
        openings: { [panel]: { bottom: `${id}.bottom` } },
        ports: { bottom: band.ports.bottom! },
      },
      afterFirst: {
        seams: [sewRuns(panel, `${id}.{i.previous}`, panel, ["top"], ["bottom"])],
      },
      atLast: {
        openings: { [panel]: { top: `${id}.top` } },
        ports: { top: band.ports.top! },
      },
    }],
    limits: [
      ...garmentLimits(id, params, ["width", "length"], { above: 0, reason: "a course has positive dimensions" }),
      {
        path: `${id}.allowance`,
        value: cloth.allowance,
        minimum: 0,
        reason: "the cut encloses the course",
      },
      bands.limit,
      {
        path: `${id}.overlap`,
        value: overlap,
        minimum: 0,
        below: length,
        reason: "the lap leaves length to wrap",
      },
    ],
  };
}
