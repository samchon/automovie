import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieStagedBody,
  IAutoMovieStagedEvent,
  IAutoMovieStagedLayer,
  IAutoMovieStagedMotion,
  IAutoMovieStagedSurface,
} from "@automovie/interface";

import type { AutoMovieKinematicsMotionWriting } from "../../services/AutoMovieKinematicsMotionWriting";
import { CurveList } from "./CurveList";
import { InstantList } from "./InstantList";
import type { ReportFinding } from "./ReportFinding";
import { admitWriting } from "./admitWriting";
import { coverBody } from "./coverBody";
import { endStagedMotion } from "./endStagedMotion";
import { openRings } from "./openRings";
import { partLinks } from "./partLinks";
import { readHolders } from "./readHolders";
import { spanOf } from "./spanOf";
import { writeCoordinates } from "./writeCoordinates";
import { writeLayers } from "./writeLayers";
import { writeLoose } from "./writeLoose";
import { writeOpened } from "./writeOpened";
import { writeOrders } from "./writeOrders";
import { writeParted } from "./writeParted";
import { writePlacements } from "./writePlacements";
import { writeRelations } from "./writeRelations";
import { writeSurfaces } from "./writeSurfaces";

/** Write curves, stored states, placements and relations as one motion that a player can read. */
export function writeCurves(
  props: AutoMovieKinematicsMotionWriting.IProps,
  report: ReportFinding,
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
  const held = readHolders(staging, schedule);
  const spans: readonly (readonly IAutoMovieMotionInterval[])[] = staging.bodies.map(
    ({ from, to }) => {
      const span: IAutoMovieMotionInterval | null = spanOf(
        schedule,
        from,
        to,
        [],
        end,
      );
      return span ? [span] : [];
    },
  );
  const entries: readonly (readonly IAutoMovieResolvedPieces[])[] = spans.map(
    ([span], body) =>
      partLinks(
        staging.bodies[body]!.id,
        coverBody(
          staging,
          schedule,
          end,
          body,
          span ?? null,
          pieces.filter((one) => one.body === body).sort(
            (a, b) => a.interval.start - b.interval.start,
          ),
          held,
          report,
        ),
        report,
      ),
  );
  const parts: readonly IAutoMovieStagedBody["loose"][] = staging.bodies.map(
    (body, number) => writeLoose(body, number, spans[number]!, loose, report),
  );

  const list: CurveList = new CurveList();
  const instants: InstantList = new InstantList(staging, schedule, interval);
  const { relations, numbers } = writeRelations(
    staging,
    schedule,
    interval,
    list,
    instants,
    report,
  );
  const bodies: readonly IAutoMovieStagedBody[] = openRings(
    interval,
    staging.bodies.map((body, number) => ({
      id: body.id,
      rig: body.rig,
      exists: spans[number]!,
      loose: parts[number]!,
      ...writeCoordinates(body, entries[number]!, list, report),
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
    })),
    report,
  );
  const surfaces: readonly IAutoMovieStagedSurface[] = writeSurfaces(staging, schedule, end, report);
  const layers: readonly IAutoMovieStagedLayer[] = writeLayers(staging, schedule, end);
  return {
    schedule,
    numbers,
    impacts,
    motion: {
      type: "staged-motion",
      staging: staging.staging.id,
      digest: "",
      interval,
      curves: list.curves,
      bodies,
      orders: writeOrders(interval, bodies),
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
