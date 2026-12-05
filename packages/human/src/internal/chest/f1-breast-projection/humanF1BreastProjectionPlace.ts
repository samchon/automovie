import { AutoMovieEngineSolidVector } from "@automovie/engine";
import type { AutoMovieVector3Tuple, IAutoMovieHumanConicLoft, IAutoMovieLoftRelief, IAutoMovieViewPart } from "@automovie/interface";
import { humanSegmentFrameUnit } from "../../kinematics/segment-frame/humanSegmentFrameUnit";

/** Carry the native mound, including its sampled and reflected sources. */
export function humanF1BreastProjectionPlace(
  family: IAutoMovieHumanConicLoft.IFamily,
  rail: number,
  advance: number,
): IAutoMovieHumanConicLoft.IFamily {
  if (advance === 0) return family;
  const native: IAutoMovieHumanConicLoft.INative | undefined = family.native;
  if (native === undefined)
    throw new Error("mammary attachment requires the native mound source");
  return {
    ...family,
    native: {
      axis: native.axis,
      source: (owner) =>
        carry(native.source({ ...owner, native }), rail, advance),
      part: (owner, stations) =>
        carry(native.part({ ...owner, native }, stations), rail, advance),
      mirror: (owner, name) =>
        humanF1BreastProjectionPlace(native.mirror({ ...owner, native }, name), rail, advance),
    },
  };
}

function carry(
  part: IAutoMovieViewPart,
  rail: number,
  advance: number,
): IAutoMovieViewPart {
  if (advance > 0) return advanceStations(part, advance);

  const first: number = part.stations[0]!;
  const root: number = first + rail;
  const hold: number = root + 0.72 * (part.stations.at(-1)! - root);
  const pitch: number = 2;
  const spans: number = Math.ceil((hold - first) / pitch) + 4;
  const rows: number = spans + 3;
  const start: number = hold - spans * pitch;
  const frame = part.axis.at(root);
  const axis: AutoMovieVector3Tuple = humanSegmentFrameUnit(
    AutoMovieEngineSolidVector.cross(frame.v, frame.u),
  );
  const gain: number = advance * (pitch / (hold - root)) ** 3;
  // Two opposite periodic cubic windows add to one around the section.
  // The station controls reproduce the cubic carry and its two vanishing jets.
  const angular: readonly number[] = [0, 0, 0, 0, 1, 1, 1, 1, 0, 0, 0];
  const heights: number[] = Array.from({ length: rows }, (_, k): number[] => {
    const i: number = spans - k + 1;
    const value: number = k < 3 || k >= rows - 3 ? 0 : gain * (i ** 3 - i);
    return angular.map((weight): number => value * weight);
  }).flat();
  const reliefs: IAutoMovieLoftRelief[] = [0, Math.PI].map(
    (phase, k): IAutoMovieLoftRelief => ({
      name: `${part.name}.proximal.${k}`,
      stations: { start, end: hold },
      phases: { start: phase, end: phase },
      axis,
      rows,
      columns: angular.length,
      heights,
    }),
  );
  return { ...part, reliefs: [...(part.reliefs ?? []), ...reliefs] };
}

// Translate material addresses on the unchanged course. In particular, a
// pole parameter must advance with its scalar knots and declared pole.
function advanceStations(
  part: IAutoMovieViewPart,
  advance: number,
): IAutoMovieViewPart {
  function outline(
    line: IAutoMovieViewPart.IOutline,
  ): IAutoMovieViewPart.IOutline {
    const p = line.parameter;
    const parameter = p === undefined
      ? undefined
      : p.type === "root"
        ? { ...p, pole: p.pole + advance }
        : { ...p, bottom: p.bottom + advance, top: p.top + advance };
    return {
      ...line,
      parameter,
      knots: line.knots.map((knot) => ({
        ...knot,
        station: knot.station + advance,
      })),
    };
  }
  function pair(view: IAutoMovieViewPart.IPair): IAutoMovieViewPart.IPair {
    return {
      positive: outline(view.positive),
      negative: outline(view.negative),
    };
  }
  function quarters<T, U>(
    values: IAutoMovieViewPart.IQuarters<T>,
    map: (value: T) => U,
  ): IAutoMovieViewPart.IQuarters<U> {
    return [map(values[0]), map(values[1]), map(values[2]), map(values[3])];
  }
  function split(piece: IAutoMovieViewPart.ISplit): IAutoMovieViewPart.ISplit {
    return {
      u: outline(piece.u),
      v: outline(piece.v),
      angle: outline(piece.angle),
      shoulder: outline(piece.shoulder),
    };
  }
  const owner = part.fullness;
  if (owner.kind !== "top")
    throw new Error("mammary attachment requires the native conic outlines");
  return {
    ...part,
    stations: part.stations.map((station) => station + advance),
    front: pair(part.front),
    side: pair(part.side),
    fullness: {
      ...owner,
      shoulders: quarters(owner.shoulders, outline),
      touch: owner.touch && quarters(owner.touch, outline),
      splits: owner.splits && quarters(owner.splits, split),
      pieces:
        owner.pieces && quarters(owner.pieces, (pieces) => pieces.map(split)),
    },
    reliefs: part.reliefs?.map((relief) => ({
      ...relief,
      stations: {
        start: relief.stations.start + advance,
        end: relief.stations.end + advance,
      },
    })),
  };
}
