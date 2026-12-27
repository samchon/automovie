import type {
  IAutoMovieGarmentDeclaration as D,
  IAutoMovieGarmentSeam,
  IAutoMovieGarmentSite,
  IAutoMovieGarmentSolid,
} from "@automovie/interface";

import type { AutoMovieArchetypeGarment as G } from "../../models/garment/AutoMovieArchetypeGarment";
import type { AutoMovieArchetypeWrap as Cover } from "../../models/garment/AutoMovieArchetypeWrap";
import { declareStrip } from "../garment-assembly/declareStrip";
import { joinPorts } from "../garment-assembly/joinPorts";
import { declareButton } from "../garment-closure/declareButton";
import { garmentCount } from "../garment-pattern/garmentCount";
import { garmentLimits } from "../garment-pattern/garmentLimits";

export function declareWrap(params: Cover.IParams): G.IBlock {
  const { id, width, length, overlap, courses, origin, ring, fastening, grain = {
    x: 1,
    y: 0,
  }, ...cloth } = params;
  const pieces: D.IPiece[] = [];
  const seams: IAutoMovieGarmentSeam[] = [];
  const closures: D.IClosure[] = [];
  const sites: IAutoMovieGarmentSite[] = [];
  const solids: IAutoMovieGarmentSolid[] = [];
  const ports: Record<string, G.IPort> = {};
  for (let i = 0; Number.isInteger(courses) && i < courses; ++i) {
    const panel: string = `${id}.${i}`;
    const band: G.IBlock = declareStrip({
      ...cloth,
      id: panel,
      width: length,
      length: width,
      grain,
      placement: {
        around: ring,
        translation: origin,
        pivot: { x: 0, y: -i * width },
      },
      free: {
        bottom: i === 0 ? `${id}.bottom` : undefined,
        top: i === courses - 1 ? `${id}.top` : undefined,
        left: `${id}.start`,
        right: `${id}.end`,
      },
    });
    pieces.push(...band.pieces);
    if (i > 0)
      seams.push(...joinPorts({ id: panel, a: ports.top!, b: band.ports.bottom! }).seams!);
    else ports.bottom = band.ports.bottom!;
    ports.top = band.ports.top!;
    ports[`start.${i}`] = band.ports.left!;
    ports[`end.${i}`] = band.ports.right!;
    if (fastening === undefined) continue;
    const pair: D.IClosure = {
      id: `${panel}.${fastening}`,
      left: { panel, point: { x: overlap / 2, y: width / 2 } },
      right: { panel, point: { x: length - overlap / 2, y: width / 2 } },
    };
    closures.push(pair);
    if (fastening === "button") {
      const button: G.IPart = declareButton({
        ...pair,
        at: {
          type: "line",
          piece: panel,
          points: [
            { x: overlap / 2, y: 0 },
            { x: overlap / 2, y: width },
          ],
        },
      });
      sites.push(...button.sites!);
      solids.push(...button.solids!);
    }
  }
  return {
    pieces,
    ports,
    seams,
    closures,
    sites,
    solids,
    limits: [
      ...garmentLimits(id, params, ["width", "length"], { above: 0, reason: "a course has positive dimensions" }),
      {
        path: `${id}.allowance`,
        value: cloth.allowance,
        minimum: 0,
        reason: "the cut encloses the course",
      },
      garmentCount(`${id}.courses`, courses, 1),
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
