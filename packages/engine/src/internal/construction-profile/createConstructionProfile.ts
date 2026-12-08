import type {
  IAutoMovieConstructionProfile,
  IAutoMovieConstructionProfileRegion,
  IAutoMovieConstructionProfileSource,
  IAutoMoviePreparedConstructionProfile,
  IAutoMovieSolidAtlas,
  IAutoMovieSolidSurface,
} from "@automovie/interface";

import { AutoMovieEngineLoftAdmissionError } from "../../geometry/AutoMovieEngineLoftAdmissionError";
import type { ICreateConstructionProfileAcrossResult } from "./ICreateConstructionProfileAcrossResult";
import type { ICreateConstructionProfilePiece } from "./ICreateConstructionProfilePiece";
import { admitConstructionProfileTopology } from "./admitConstructionProfileTopology";
import { constructionProfileSurface } from "./constructionProfileSurface";
import { createConstructionProfileInside } from "./createConstructionProfileInside";
import { createConstructionProfileInterval } from "./createConstructionProfileInterval";
import { createConstructionProfileJoined } from "./createConstructionProfileJoined";
import { createConstructionProfilePhase } from "./createConstructionProfilePhase";

export function createConstructionProfile(
  source: IAutoMovieConstructionProfileSource,
): IAutoMoviePreparedConstructionProfile.IPrepared {
  const definition: IAutoMovieConstructionProfile = structuredClone(
    source.definition,
  );
  if (
    !definition.name ||
    !createConstructionProfileInterval([1000 * definition.domain[0], 1000 * definition.domain[1]]) ||
    definition.plane !== source.plane.id ||
    !definition.revisions.source ||
    !definition.revisions.constraints ||
    !definition.revisions.topology
  )
    AutoMovieEngineLoftAdmissionError.refuse(
      "The original profile has no retained domain or matching plane owner.",
    );
  admitConstructionProfileTopology(definition, source);
  const records: ICreateConstructionProfilePiece[] = [];
  const byPiece: Map<string, ICreateConstructionProfilePiece> = new Map();
  const byLoop: Map<string, ICreateConstructionProfilePiece[]> = new Map();
  const byRegion: Map<string, IAutoMovieConstructionProfileRegion> =
    new Map();
  for (const loop of definition.loops) {
    if (
      !loop.id ||
      byLoop.has(loop.id) ||
      !createConstructionProfileInterval(loop.domain) ||
      !createConstructionProfileInside(loop.domain, definition.domain) ||
      loop.pieces.length === 0 ||
      (loop.orientation !== 1 && loop.orientation !== -1) ||
      (loop.surfaceOrientation !== undefined &&
        loop.surfaceOrientation !== 1 &&
        loop.surfaceOrientation !== -1) ||
      (loop.kind !== "outer" && loop.kind !== "hole")
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        "The original profile has a malformed, duplicate or empty loop.",
      );
    const offset: number = records.length;
    const loopRecords: ICreateConstructionProfilePiece[] = [];
    byLoop.set(loop.id, loopRecords);
    for (const piece of loop.pieces) {
      const curve: IAutoMovieConstructionProfileSource.ICurve | undefined =
        source.curves.get(piece.source);
      if (
        !piece.id ||
        byPiece.has(piece.id) ||
        !piece.branch ||
        !createConstructionProfileInterval(piece.clock) ||
        (piece.direction !== 1 && piece.direction !== -1) ||
        curve === undefined ||
        !createConstructionProfileInterval(curve.domain) ||
        !createConstructionProfileInterval(curve.clock) ||
        !createConstructionProfileInside(
          [1000 * loop.domain[0], 1000 * loop.domain[1]],
          curve.domain,
        ) ||
        !createConstructionProfileInside(piece.clock, curve.clock)
      )
        AutoMovieEngineLoftAdmissionError.refuse(
          `Original profile piece ${piece.id} has an unavailable owner or invalid interval.`,
        );
      const index: number = records.length;
      const record: ICreateConstructionProfilePiece = {
        index,
        previous:
          offset +
          ((index - offset + loop.pieces.length - 1) % loop.pieces.length),
        next: offset + ((index - offset + 1) % loop.pieces.length),
        piece,
        loop,
        curve: curve!,
        surface: constructionProfileSurface(
          source,
          definition.name,
          loop,
          piece,
          curve!,
        ),
      };
      records.push(record);
      loopRecords.push(record);
      byPiece.set(piece.id, record);
    }
  }
  if (records.length === 0)
    AutoMovieEngineLoftAdmissionError.refuse(
      "An original profile needs at least one actual loop.",
    );
  const guideIds: Set<string> = new Set();
  for (const guide of definition.guides) {
    const record: ICreateConstructionProfilePiece | undefined = byPiece.get(
      guide.piece,
    );
    if (
      !guide.id ||
      guideIds.has(guide.id) ||
      record === undefined ||
      guide.clock < record.piece.clock[0] ||
      guide.clock > record.piece.clock[1]
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        `Original guide ${guide.id} has no valid piece/clock address.`,
      );
    guideIds.add(guide.id);
  }
  const regionPieces: Map<string, Set<string>> = new Map();
  for (const region of definition.regions) {
    if (
      !region.id ||
      byRegion.has(region.id) ||
      !region.material ||
      !region.binding ||
      region.pieces.length === 0 ||
      region.pieces.some((id: string): boolean => !byPiece.has(id))
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        `Original region ${region.id} has no valid piece/material/binding address.`,
      );
    const domain: readonly [number, number] =
      region.domain ?? definition.domain;
    const hasTrim: boolean =
      region.trim !== undefined && region.trim !== null;
    const trim: IAutoMovieConstructionProfileSource.IRegion | undefined =
      hasTrim ? source.regions?.get(region.trim!) : undefined;
    if (
      !createConstructionProfileInterval(domain) ||
      !createConstructionProfileInside(domain, definition.domain) ||
      (hasTrim &&
        (trim === undefined ||
          !createConstructionProfileInterval(trim.domain) ||
          !createConstructionProfileInside([1000 * domain[0], 1000 * domain[1]], trim.domain)))
    )
      AutoMovieEngineLoftAdmissionError.refuse(
        `Original region ${region.id} has an unavailable active domain or trim owner.`,
      );
    regionPieces.set(region.id, new Set(region.pieces));
    byRegion.set(region.id, region);
  }
  const surfaces: Map<string, IAutoMovieSolidSurface> = new Map(
    records.map(
      (record: ICreateConstructionProfilePiece): [string, IAutoMovieSolidSurface] => [
        record.piece.id,
        record.surface,
      ],
    ),
  );
  const originals: Map<string, IAutoMovieSolidSurface> = new Map(
    records.map(
      (record: ICreateConstructionProfilePiece): [string, IAutoMovieSolidSurface] => [
        record.piece.id,
        constructionProfileSurface(
          source,
          definition.name,
          record.loop,
          record.piece,
          record.curve,
          record.curve.domain,
        ),
      ],
    ),
  );
  const atlas: IAutoMovieSolidAtlas = {
    name: definition.name,
    faces: records.map(
      (record: ICreateConstructionProfilePiece): IAutoMovieSolidSurface => record.surface,
    ),
    kept: (face: number, u: number, v: number): boolean => {
      const current: ICreateConstructionProfilePiece | undefined = records[face];
      return (
        current !== undefined &&
        u >= current.surface.domain![0] &&
        u <= current.surface.domain![1] &&
        (current.surface.period !== undefined || (v >= 0 && v <= 1))
      );
    },
    across: (
      face: number,
      u: number,
      v: number,
    ): ICreateConstructionProfileAcrossResult | null => {
      const current: ICreateConstructionProfilePiece | undefined = records[face];
      if (
        current === undefined ||
        current.surface.period !== undefined ||
        u < current.surface.domain![0] ||
        u > current.surface.domain![1] ||
        (v >= 0 && v <= 1)
      )
        return null;
      const neighbor: number = v < 0 ? current.previous : current.next;
      const target: number = v < 0 ? 1 : 0;
      createConstructionProfileJoined(
        current.surface.point!(u, v < 0 ? 0 : 1),
        records[neighbor]!.surface.point!(u, target),
        current.loop.id,
      );
      return { face: neighbor, u, v: target };
    },
  };
  return {
    definition,
    atlas,
    surfaces,
    originals,
    phase: createConstructionProfilePhase(source, definition),
    section: (station: number): readonly string[] => {
      if (
        station < 1000 * definition.domain[0] ||
        station > 1000 * definition.domain[1]
      )
        AutoMovieEngineLoftAdmissionError.refuse(
          "Original section query is outside its retained domain.",
        );
      const active: string[] = [];
      for (const loop of definition.loops) {
        if (
          station < 1000 * loop.domain[0] ||
          station > 1000 * loop.domain[1]
        )
          continue;
        const pieces: ICreateConstructionProfilePiece[] = byLoop.get(loop.id)!;
        for (let index: number = 0; index < pieces.length; index++) {
          const end: readonly number[] = pieces[index]!.surface.point!(
            station,
            1,
          );
          const start: readonly number[] = pieces[
            (index + 1) % pieces.length
          ]!.surface.point!(station, 0);
          createConstructionProfileJoined(end, start, loop.id);
        }
        active.push(loop.id);
      }
      if (active.length === 0)
        AutoMovieEngineLoftAdmissionError.refuse(
          "No original loop owns this profile station.",
        );
      return active;
    },
    contains: (
      regionId: string,
      pieceId: string,
      station: number,
      coordinate: number,
    ): boolean => {
      const region: IAutoMovieConstructionProfileRegion | undefined =
        byRegion.get(regionId);
      const record: ICreateConstructionProfilePiece | undefined = byPiece.get(pieceId);
      if (region === undefined || record === undefined)
        AutoMovieEngineLoftAdmissionError.refuse(
          "Original region query has an unknown region or piece address.",
        );
      const domain: readonly [number, number] =
        region!.domain ?? definition.domain;
      if (
        coordinate < 0 ||
        coordinate > 1 ||
        !regionPieces.get(regionId)!.has(pieceId) ||
        !atlas.kept(record!.index, station, coordinate) ||
        station < 1000 * domain[0] ||
        station > 1000 * domain[1]
      )
        return false;
      const original: number =
        record!.piece.clock[record!.piece.direction === 1 ? 0 : 1] +
        record!.piece.direction *
          (record!.piece.clock[1] - record!.piece.clock[0]) *
          coordinate;
      return region!.trim === undefined || region!.trim === null
        ? true
        : source.regions!.get(region!.trim)!.contains(station, original);
    },
  };
}
