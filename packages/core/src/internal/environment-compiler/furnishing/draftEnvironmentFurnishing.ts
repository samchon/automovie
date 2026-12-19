import type {
  IAutoMovieEnvironmentFurnishing,
  IAutoMovieEnvironmentRoomSpace,
  IAutoMovieRegionTriangulation,
  IAutoMovieTransform,
} from "@automovie/interface";

import { preparePoint } from "../../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../../rigid-transforms/transform/compose";
import { rotateVector } from "../../rotation/quaternion/rotateVector";
import type { IEnvironmentDraft } from "../IEnvironmentDraft";
import type { IEnvironmentDraftContext } from "../IEnvironmentDraftContext";
import type { IEnvironmentFinding } from "../IEnvironmentFinding";
import type { IEnvironmentForm } from "../IEnvironmentForm";
import type { IEnvironmentOutline } from "../IEnvironmentOutline";
import type { IEnvironmentPlacement } from "../IEnvironmentPlacement";
import type { IEnvironmentRoom } from "../IEnvironmentRoom";
import type { IEnvironmentRoomSide } from "../IEnvironmentRoomSide";
import type { IEnvironmentScope } from "../IEnvironmentScope";
import type { IEnvironmentStep } from "../IEnvironmentStep";
import type { IEnvironmentTaken } from "../IEnvironmentTaken";
import { describeEnvironmentId } from "../describeEnvironmentId";
import { keyEnvironmentResult } from "../keyEnvironmentResult";
import { planEnvironmentOutline } from "../planEnvironmentOutline";
import type { IFurnishOverrides } from "./IFurnishOverrides";
import type { IFurnishPiece } from "./IFurnishPiece";
import type { IFurnishPlaced } from "./IFurnishPlaced";
import type { IFurnishRow } from "./IFurnishRow";
import type { IFurnishSet } from "./IFurnishSet";
import { admitFurnishOverrides } from "./admitFurnishOverrides";
import { admitFurnishPieces } from "./admitFurnishPieces";
import { admitFurnishRow } from "./admitFurnishRow";
import { describeFurnishBounds } from "./describeFurnishBounds";
import { layFurnishing } from "./layFurnishing";
import { nameFurnishMember } from "./nameFurnishMember";

/**
 * Draft what stands in a room.
 *
 * A room of a stated size is laid out here, so equal rooms share one layout. A
 * building's room is laid out once its building is known.
 */
export function draftEnvironmentFurnishing(
  content: IAutoMovieEnvironmentFurnishing,
  context: IEnvironmentDraftContext,
): IEnvironmentDraft | null {
  let refused: boolean = false;
  const watched: IEnvironmentDraftContext = {
    report: (finding: IEnvironmentFinding): void => {
      refused = true;
      context.report(finding);
    },
    model: (source, path) => {
      const read = context.model(source, path);
      refused ||= read === null;
      return read;
    },
  };
  const { report } = watched;
  const { room } = content;
  const roomType: unknown = room.type;
  if (roomType !== "size" && roomType !== "room") {
    watched.report({
      kind: "parameter",
      axis: "room.type",
      value: roomType,
      reason: `"${String(roomType)}" is no room`,
      fix: 'state a room "size" or name a building room',
    });
    return null;
  }
  const sized: IEnvironmentRoom | null =
    room.type === "size" ? measureRoom(room, report) : null;
  const kept: IEnvironmentTaken[] = keepFloor(content, sized, report);
  const overrides: IFurnishOverrides = admitFurnishOverrides(content, report);
  const set: IFurnishSet | null = admitFurnishPieces(
    content.pieces ?? [],
    "pieces",
    ["at", "wall", "next", "beside", "on"],
    watched,
    overrides.pieces,
  );
  const rows: (IFurnishRow | null)[] = (content.rows ?? []).map(
    (row): IFurnishRow | null =>
      admitFurnishRow(row, overrides.moves.get(row.id) ?? [], watched),
  );
  if (refused || set === null || !rows.every((row) => row !== null))
    return null;
  const names: ReadonlyMap<string, IFurnishPiece> | null = nameFurnishing(
    set,
    rows,
    report,
  );
  if (names === null) return null;

  if (room.type === "size") {
    const placed: readonly IFurnishPlaced[] | undefined = layFurnishing(
      sized!,
      kept,
      set,
      rows,
      report,
    );
    if (placed === undefined) return null;
    const anchors: Map<string, IAutoMovieTransform> = new Map();
    for (const { name, piece, frame } of placed) {
      anchors.set(name, frame);
      for (const site of piece.model.affordances ?? [])
        anchors.set(`${name}/${site.id}`, compose(frame, site.frame));
    }
    return {
      anchors,
      expand: ({ entry, name }: IEnvironmentScope): IEnvironmentStep[] => {
        const origin: string = keyEnvironmentResult("anchor", entry);
        return [
          {
            id: keyEnvironmentResult("form", entry),
            needs: [{ id: origin, path: "room" }],
            run: (read): IEnvironmentForm => publish(name, placed, read(origin)),
          },
        ];
      },
    };
  }

  const target: string = keyEnvironmentResult("room", room.room);
  return {
    anchors: new Map(),
    on: { anchor: room.room, path: "room.room" },
    expand: ({
      entry,
      name,
      report: refuse,
    }: IEnvironmentScope): IEnvironmentStep[] => {
      const origin: string = keyEnvironmentResult("anchor", entry);
      const own: string = keyEnvironmentResult("own", entry);
      const needs = [origin, own].map((id) => ({ id, path: "room.room" }));
      const frames: IEnvironmentStep[] = [...names].flatMap(
        ([key, { model }]): IEnvironmentStep[] => {
          const at: string = `${origin}/${key}`;
          return [
            {
              id: at,
              needs,
              run: (read): IAutoMovieTransform =>
                compose(
                  read(origin),
                  read<readonly IFurnishPlaced[]>(own).find(
                    (placed): boolean => placed.name === key,
                  )!.frame,
                ),
            },
            ...(model.affordances ?? []).map(
              (site): IEnvironmentStep => ({
                id: `${at}/${site.id}`,
                needs: [{ id: at, path: "room.room" }],
                run: (read): IAutoMovieTransform =>
                  compose(read(at), site.frame),
              }),
            ),
          ];
        },
      );
      return [
        {
          id: own,
          needs: [{ id: target, path: "room.room" }],
          run: (read): readonly IFurnishPlaced[] | undefined =>
            layFurnishing(read(target), kept, set, rows, refuse),
        },
        ...frames,
        {
          id: keyEnvironmentResult("form", entry),
          needs,
          run: (read): IEnvironmentForm =>
            publish(name, read(own), read(origin)),
        },
      ];
    },
  };
}

/** A rectangle about the origin, whose sides are its walls. */
function measureRoom(
  { width, depth }: Extract<IAutoMovieEnvironmentRoomSpace, { type: "size" }>,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentRoom | null {
  const outline: IEnvironmentOutline | null = planEnvironmentOutline(
    { type: "rectangle", x: -width / 2, z: -depth / 2, width, depth },
    "room",
    report,
  );
  if (outline === null) return null;
  const { points }: IAutoMovieRegionTriangulation = outline.region;
  return {
    outer: points.map(
      (from, at): IEnvironmentRoomSide => ({
        edge: outline.edges[at]!,
        from,
        to: points[(at + 1) % points.length]!,
      }),
    ),
    holes: [],
    taken: [],
  };
}

/** The triangles of every area that stays free, under the area's name. */
function keepFloor(
  { keepClear }: IAutoMovieEnvironmentFurnishing,
  room: IEnvironmentRoom | null,
  report: (finding: IEnvironmentFinding) => void,
): IEnvironmentTaken[] {
  const bounds: string | null =
    room === null
      ? null
      : describeFurnishBounds([room.outer.map(({ from }) => from)]);
  const names: Set<string> = new Set();
  return (keepClear ?? []).flatMap(({ id, outline }): IEnvironmentTaken[] => {
    const path: string = `keepClear.${id}`;
    const bad: string | null = names.has(id)
      ? `two areas are named "${id}"`
      : describeEnvironmentId(id);
    names.add(id);
    if (bad !== null)
      report({
        kind: "parameter",
        axis: path,
        value: id,
        reason: bad,
        fix: "give each area a name of its own",
      });
    const area: IEnvironmentOutline | null = planEnvironmentOutline(
      outline,
      `${path}.outline`,
      (finding): void =>
        report({ ...finding, fix: bounds ?? finding.fix }),
    );
    if (area === null) return [];
    const { points, triangles } = area.region;
    return Array.from(
      { length: triangles.length / 3 },
      (_, at): IEnvironmentTaken => ({
        name: id,
        area: triangles
          .slice(3 * at, 3 * at + 3)
          .map((corner) => points[corner]!),
      }),
    );
  });
}

/** Every piece by its name, when no two frames have one name. */
function nameFurnishing(
  set: IFurnishSet,
  rows: readonly IFurnishRow[],
  report: (finding: IEnvironmentFinding) => void,
): ReadonlyMap<string, IFurnishPiece> | null {
  const pieces: Map<string, IFurnishPiece> = new Map();
  const frames: Set<string> = new Set();
  let clear: boolean = true;
  const name = (key: string, piece: IFurnishPiece, path: string): void => {
    for (const frame of [
      key,
      ...(piece.model.affordances ?? []).map(({ id }) => `${key}/${id}`),
    ]) {
      if (frames.has(frame)) {
        clear = false;
        report({
          kind: "parameter",
          axis: path,
          value: frame,
          reason: `two frames are named "${frame}"`,
          fix: "rename the piece, the row or the site",
        });
      }
      frames.add(frame);
    }
    pieces.set(key, piece);
  };
  for (const piece of set.pieces) name(piece.stated.id, piece, piece.path);
  const ids: Set<string> = new Set(set.pieces.map(({ stated }) => stated.id));
  for (const { stated, set: group } of rows) {
    const path: string = `rows.${stated.id}`;
    const bad: string | null = ids.has(stated.id)
      ? `a piece or another row is named "${stated.id}"`
      : describeEnvironmentId(stated.id);
    ids.add(stated.id);
    if (bad !== null) {
      clear = false;
      report({
        kind: "parameter",
        axis: path,
        value: stated.id,
        reason: bad,
        fix: "give each piece and row a name of its own without a slash",
      });
      continue;
    }
    for (let number: number = 1; number <= stated.count; ++number)
      for (const piece of group.pieces)
        name(
          nameFurnishMember(stated, number, piece.stated.id),
          piece,
          piece.path,
        );
  }
  return clear ? pieces : null;
}

/** The pieces in the world, and the wall behind each that stands against one. */
function publish(
  name: string,
  placed: readonly IFurnishPlaced[],
  frame: IAutoMovieTransform,
): IEnvironmentForm {
  const place = preparePoint({
    position: frame.translation,
    rotation: frame.rotation,
  });
  const mounts = placed.flatMap((piece) => {
    if (piece.mount === null) return [];
    const { wall, point } = piece.mount;
    return [
      {
        node: `${name}/${piece.name}`,
        wall: `${name}/walls/${wall.edge}`,
        point: place({ x: point.x, y: 0, z: point.y }),
        normal: rotateVector(
          frame.rotation,
          rotateVector(wall.frame.rotation, { x: 0, y: 0, z: 1 }),
        ),
      },
    ];
  });
  return {
    placements: placed.map(
      (piece): IEnvironmentPlacement => ({
        node: `${name}/${piece.name}`,
        model: piece.piece.model,
        frame: compose(frame, piece.frame),
        ...(piece.piece.stated.prop === undefined
          ? {}
          : { prop: piece.piece.stated.prop }),
      }),
    ),
    ...(mounts.length === 0 ? {} : { mounts }),
  };
}
