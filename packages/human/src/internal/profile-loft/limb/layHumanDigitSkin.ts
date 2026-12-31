import { AutoMovieGeometrySolidVector, AutoMovieGeometryUnitStepOperations } from "@automovie/geometry";
import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { IHumanLimbTube } from "./IHumanLimbTube";
import type { IHumanNail } from "./IHumanNail";
import { sinkHumanLimb } from "./sinkHumanLimb";

/**
 * The skin rises to a bank round the nail and falls from it to the bed under
 * the plate. Heights count from the bare skin in halves of the plate's breadth,
 * and so do the distances from the nail's middle: where the bank begins, its
 * crest and where the bed is reached. It rises over about a plate's half breadth. Over
 * a shorter way its foot would show as a crease round the nail.
 */
const BANK = { height: 0.06, from: 2.3, crest: 1.25 } as const;
const BED = { depth: 0.28, from: 0.65 } as const;

/**
 * The law by which a digit's bare skin dives at its root and folds round its
 * nail. It takes one point at a time, so a row and a single vertex share it.
 */
export function layHumanDigitSkin(
  tube: IHumanLimbTube, nail: IHumanNail,
): layHumanDigitSkin.ILaw {
  const [root, edge]: [number, number] = [nail.placeAt(0), nail.placeAt(1)];
  let station: number | undefined;
  let sink: number | undefined;
  let frame: ReturnType<IHumanLimbTube["frame"]> | undefined;
  let bankHeight: number | undefined;
  const beforeBank = (share: number): boolean => share <= 1 && Math.abs(2 * share - 1) >= BANK.from;
  return {
    beyond: BANK.from,
    beforeBank,
    shareAt: (place) => (place - root) / (edge - root),
    offsetAt: (turn) => (((90 - turn) % 360 + 540) % 360 - 180) / nail.span,
    distance: (share, offset) => {
      // A superellipse's distance is at least either absolute coordinate.
      if (Math.abs(offset) >= BANK.from || beforeBank(share))
        return BANK.from;
      return Math.min(BANK.from, nail.distance(share, offset));
    },
    lay: (place, turn, bare, share, off, normal) => {
      // A side-only dive varies round the section. Every other dive has one
      // depth, and only buried points ever need the frame.
      if (!Object.is(place, station)) {
        station = place;
        frame = undefined;
        bankHeight = undefined;
        sink = tube.reach.sides ? undefined : sinkHumanLimb(tube, place, turn);
      }
      const rawSink: number = sink ?? sinkHumanLimb(tube, place, turn);
      if (rawSink <= 0 && off >= BANK.from) return bare;
      let sx: number = 0;
      let sy: number = 0;
      let sz: number = 0;
      if (rawSink > 0) {
        // The carrier can shear the digit onto the ground. Only its
        // own bearing knows the inverse transform into the bare section.
        frame ??= tube.frame(place);
        const { out } = tube.bearing(bare, place);
        const radial = AutoMovieGeometrySolidVector.dot(AutoMovieGeometrySolidVector.sub(bare, frame.origin), out);
        const down = -Math.min(rawSink, 0.65 * Math.max(0, radial));
        sx = out[0] * down;
        sy = out[1] * down;
        sz = out[2] * down;
        // The inverse bearing belongs to the original digit plane.
        // Apply the ground shear to the buried endpoint as well.
        // Nail normals below are already measured on the carried skin.
        if (tube.offset) {
          const buried = tube.offset(bare, [sx, sy, sz]);
          if (normal === undefined) return buried;
          sx = buried[0] - bare[0];
          sy = buried[1] - bare[1];
          sz = buried[2] - bare[2];
        }
      }
      if (normal === undefined) return [bare[0] + sx, bare[1] + sy, bare[2] + sz];
      bankHeight ??= BANK.height * (1 - nail.free(share));
      const bank: number = bankHeight *
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (BANK.from - off) / (BANK.from - BANK.crest));
      const bed: number = BED.depth *
        AutoMovieGeometryUnitStepOperations.smoothstepBetween(0, 1, (BANK.crest - off) / (BANK.crest - BED.from));
      const lift: number = nail.wide * (bank - bed);
      return [bare[0] + (sx + normal[0] * lift), bare[1] + (sy + normal[1] * lift), bare[2] + (sz + normal[2] * lift)];
    },
  };
}

export namespace layHumanDigitSkin {
  export interface ILaw {
    /** Distance from the nail at which its bank begins. The skin beyond it needs no normal. */
    readonly beyond: number;
    /** Whether the entire row precedes the bank. */
    beforeBank(share: number): boolean;
    /** Share of the plate's length at a place. */
    shareAt(place: number): number;
    /** Way of a direction in degrees from the middle of the plate, in halves of its breadth. */
    offsetAt(turn: number): number;
    /** Distance from the middle of the plate, at most `beyond`. */
    distance(share: number, offset: number): number;
    /**
     * Skin at a point of the bare digit.
     *
     * @param off Its `distance`.
     * @param normal Way out of the bare skin there, exactly when `off` is below `beyond`.
     */
    lay(
      place: number, turn: number, bare: AutoMovieVector3Tuple, share: number, off: number,
      normal: AutoMovieVector3Tuple | undefined,
    ): AutoMovieVector3Tuple;
  }
}
