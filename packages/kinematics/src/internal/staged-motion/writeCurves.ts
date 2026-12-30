import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedBody,
  IAutoMovieStagedEvent,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieStagedRelation,
  IAutoMovieStagedSurface,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { groupPieces } from "../piece-joining/groupPieces";
import { CurveList } from "./CurveList";
import type { IJoinedCoordinates } from "./IJoinedCoordinates";
import type { IWritingBase } from "./IWritingBase";
import { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";
import { admitWriting } from "./admitWriting";
import { endStagedMotion } from "./endStagedMotion";
import { openRings } from "./openRings";
import { prepareWriting } from "./prepareWriting";
import { writeLayers } from "./writeLayers";
import { writeLoose } from "./writeLoose";
import { writeOpened } from "./writeOpened";
import { writeOrders } from "./writeOrders";
import { writeParted } from "./writeParted";
import { writePlacements } from "./writePlacements";
import { writeRelations } from "./writeRelations";
import { writeSurfaces } from "./writeSurfaces";

/**
 * Write curves, stored states, placements and relations as one motion that a player can read.
 *
 * @param base What `prepareWriting` has found for this staging and these seconds, where somebody
 *   has it already.
 */
export function writeCurves(
  props: AutoMovieKinematicsMotionWriting.IProps,
  report: ReportFinding,
  base?: IWritingBase,
): IWrittenCurves {
  const admitted: ReturnType<typeof admitWriting> = admitWriting(props, report);
  const { staging, schedule, end } = admitted;
  const interval: IAutoMovieMotionInterval = {
    start: schedule.seconds[0]!,
    end,
  };
  const { pieces, loose, events: impacts, opened = [] } = endStagedMotion(
    admitted,
    end,
  );
  const { cover, join, relations: prepared, spans }: IWritingBase = base ??
    prepareWriting(staging, schedule, end);
  const { numbers } = prepared;
  const grouped = groupPieces(pieces);
  const entries: readonly (readonly IAutoMovieResolvedPieces[])[] = spans.map(
    (_, body) =>
      cover(
        body,
        (grouped.get(body) ?? []).sort(
          (a, b) => a.interval.start - b.interval.start,
        ),
        report,
      ),
  );
  const parts: readonly IAutoMovieStagedBody["loose"][] = staging.bodies.map(
    (body, number) => writeLoose(body, number, spans[number]!, loose, report),
  );

  const list: CurveList = new CurveList();
  const instants: InstantList = new InstantList(staging, schedule, interval);
  const relations: readonly IAutoMovieStagedRelation[] = writeRelations(
    staging,
    prepared,
    list,
    instants,
    report,
  );
  const numberCoordinates = (
    body: number,
  ): Pick<IAutoMovieStagedBody, "coordinates" | "still"> => {
    const { curves, still }: IJoinedCoordinates = join(
      body,
      entries[body]!,
      report,
    );
    return {
      coordinates: Int32Array.from(curves, (curve) => (curve === null
        ? -1
        : list.add(curve))),
      still,
    };
  };
  const starts = new Map<number, AutoMovieKinematicsMotionWriting.IStart>();
  for (const own of props.starts ?? []) {
    const { body } = own;
    if (!starts.has(body)) starts.set(body, own);
  }
  const startOf = (number: number): Pick<IAutoMovieStagedBody, "start"> => {
    const own = starts.get(number);
    return own === undefined
      ? {}
      : { start: { root: own.root, values: own.values } };
  };
  const { bodies, holdings }: ReturnType<typeof openRings> = openRings(
    interval,
    staging.bodies.map((body, number) => ({
      id: body.id,
      rig: body.rig,
      exists: spans[number]!,
      ...(body.pickup === undefined ? {} : { pickup: schedule.seconds[body.pickup]! }),
      loose: parts[number]!,
      ...numberCoordinates(number),
      placements: writePlacements(
        staging,
        entries[number]!,
        numbers,
        spans,
        list,
        report,
      ),
      ...writeParted(body.id, entries[number]!, list, report),
      ...writeOpened(body, number, opened, report),
      ...startOf(number),
    })),
    report,
  );
  const surfaces: readonly IAutoMovieStagedSurface[] = writeSurfaces(
    staging,
    schedule,
    end,
    report,
  );
  const layers: readonly IAutoMovieStagedLayer[] = writeLayers(
    staging,
    schedule,
    end,
  );
  return {
    schedule,
    numbers,
    impacts,
    motion: {
      type: "staged-motion",
      staging: staging.staging.id,
      digest: "",
      interval,
      gravity: staging.staging.gravity,
      curves: list.curves,
      bodies,
      orders: writeOrders(holdings),
      relations,
      events: [],
      instants: instants.instants,
      ...(surfaces.length === 0 ? {} : { surfaces }),
      ...(layers.length === 0 ? {} : { layers }),
    },
  };
}

/** A motion whose curves, placements and relations are there, and nothing that a player has to tell. */
interface IWrittenCurves extends Pick<
  AutoMovieKinematicsMotionWriting.IProps,
  "schedule"
> {
  /** The motion without events and a digest. */
  readonly motion: IAutoMovieStagedMotion;

  /** Number of each statement among the relations of the motion, -1 for others. */
  readonly numbers: Int32Array;

  /** The impacts up to its end. */
  readonly impacts: readonly IAutoMovieStagedEvent[];
}
