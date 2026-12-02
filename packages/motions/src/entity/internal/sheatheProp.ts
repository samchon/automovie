import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieAffordance,
  IAutoMovieMotionHumanProp,
  IAutoMovieMotionHumanSheath,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/*
 * Seat a blade in a carrier and derive, on the carrier's mouth axis, the seat
 * where the blade's frame sits, the entry where it sits once drawn, a slider
 * from the seat toward the entry and a socket riding it, the carrier's guide.
 * The line is the carrier's own, so it holds for a canted or a worn one alike.
 */
export function sheatheProp(
  carrier: IAutoMovieMotionHumanProp,
  blade: IAutoMovieMotionHumanProp,
  params: IAutoMovieMotionHumanSheath.IParams,
): IAutoMovieMotionHumanSheath.IStaging {
  const mouth: IAutoMovieAffordance = find(carrier, params.mouth, "mouth");
  const tip: IAutoMovieAffordance = find(blade, params.tip, "tip");
  find(blade, params.handle, "handle");
  if (params.clearance <= 0)
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "clearance",
      value: params.clearance,
      feasible: {
        kind: "range",
        unit: "m",
        minimum: 0,
        maximum: null,
      },
      reason: "the drawn tip must clear the mouth by a positive distance",
      fix: "give a positive clearance in metres",
    });
  if (
    blade.worn !== undefined ||
    blade.mounted !== undefined ||
    blade.motion !== undefined ||
    blade.fixed === true
  )
    throw new AutoMovieMotionHumanRefusal({
      kind: "parameter",
      axis: "blade",
      value: blade.subject,
      feasible: { kind: "alternatives", values: ["a free rigid prop"] },
      reason: "a sheathed blade rides its carrier from the start",
      fix: "stage the blade without worn, mounted, motion or fixed",
    });

  // The tip must lie on the blade's own +Y for the seat's turn to aim it.
  const reach: number = AutoMovieEngineVector3.length(tip.frame.translation);
  const along: IAutoMovieVector3 = AutoMovieEngineVector3.scale(
    tip.frame.translation,
    1 / reach,
  );
  if (reach <= 0 || Math.acos(Math.min(1, along.y)) > AXIS)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "tip",
      value: params.tip,
      feasible: { kind: "alternatives", values: ["a tip on the blade's +Y"] },
      reason:
        "the blade slides along the mouth's axis only when its tip lies on its own +Y",
      fix: "stage a blade modelled along +Y from its shoulder",
    });

  const withdrawal: number = reach + params.clearance;
  const socketsAt: ReturnType<typeof prepareSockets> =
    prepareSockets(withdrawal);
  // The sockets of the mouth at rest, fixed whole: a carrier that is not
  // articulated keeps its mouth at rest in every pose.
  const socketsOf: (travel: number) => IAutoMovieAffordance[] =
    socketsAt(mouth);
  const rest: IAutoMovieAffordance[] = socketsOf(0);
  const down: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    mouth.frame.rotation,
    { x: 0, y: -1, z: 0 },
  );

  // The slide socket rides the slider's travel, and a carrier whose own
  // parts move is read posed, so the derived sockets are derived again
  // from each pose of its mouth.
  function posed(
    state: Readonly<Record<string, number>>,
  ): IAutoMovieMotionHumanProp.IPosed {
    // The carrier's own model poses only its own articulations, not the
    // slider's travel.
    const { [SLIDER]: slid, ...own } = state;
    const shown: IAutoMovieMotionHumanProp.IPosed =
      carrier.articulate === undefined
        ? { affordances: carrier.affordances ?? [] }
        : carrier.articulate(own);
    // An articulated carrier moves its mouth, so its sockets are derived from
    // the mouth it shows.
    const sockets: (travel: number) => IAutoMovieAffordance[] =
      carrier.articulate === undefined
        ? socketsOf
        : socketsAt(
            shown.affordances.find(
              (affordance: IAutoMovieAffordance): boolean =>
                affordance.id === params.mouth,
            ) ?? mouth,
          );
    const travel: number = Math.min(
      withdrawal,
      Math.max(0, slid ?? 0),
    );
    return {
      ...shown,
      affordances: [...shown.affordances, ...sockets(travel)],
    };
  }
  // The carrier's points are keyed by id, as its contract states them.
  const points: Record<string, IAutoMovieMotionHumanProp.IPointsEntry> = {
    ...carrier.points,
  };
  for (const affordance of rest)
    points[affordance.id] = {
      point: affordance.frame.translation,
      normal: down,
    };
  return {
    carrier: {
      ...carrier,
      points,
      affordances: [...(carrier.affordances ?? []), ...rest],
      hasArticulations: true,
      articulate: posed,
    },
    blade: {
      ...blade,
      mounted: {
        prop: carrier.subject,
        point: SEAT,
        offset: {
          position: { x: 0, y: 0, z: 0 },
          rotation: AutoMovieEngineQuaternion.identity(),
        },
      },
    },
    sheath: {
      blade: blade.subject,
      carrier: carrier.subject,
      handle: params.handle,
      seat: SEAT,
      entry: ENTRY,
      slider: SLIDER,
      slide: SLIDE,
    },
  };
}

/*
 * The seat on the mouth, turned half about its `X` so a blade's `+Y` runs into
 * the carrier; the entry the withdrawal out along the mouth's `+Y`; the slider
 * from the seat toward the entry, its `+X` along that line; and the slide
 * socket at the slider's travel.
 */
function prepareSockets(
  withdrawal: number,
): (mouth: IAutoMovieAffordance) => (travel: number) => IAutoMovieAffordance[] {
  // The two turns are fixed whole: half a turn about `X`, a quarter about `Z`.
  const flip: IAutoMovieQuaternion = AutoMovieEngineQuaternion.prepareAxisAngle({
    x: 1,
    y: 0,
    z: 0,
  })(180);
  const quarter: IAutoMovieQuaternion =
    AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 0, z: 1 })(90);
  return (
    mouth: IAutoMovieAffordance,
  ): ((travel: number) => IAutoMovieAffordance[]) => {
    const rotation: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
      AutoMovieEngineQuaternion.multiply(mouth.frame.rotation, flip),
    );
    const out: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
      mouth.frame.rotation,
      {
        x: 0,
        y: 1,
        z: 0,
      },
    );
    function at(distance: number): IAutoMovieVector3 {
      return AutoMovieEngineVector3.add(
        mouth.frame.translation,
        AutoMovieEngineVector3.scale(out, distance),
      );
    }
    // The seat, the entry and the slider stay where the mouth puts them.
    const fixed: IAutoMovieAffordance[] = [
      {
        id: SEAT,
        kind: "socket",
        frame: {
          translation: mouth.frame.translation,
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
      {
        id: ENTRY,
        kind: "socket",
        frame: {
          translation: at(withdrawal),
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
      {
        id: SLIDER,
        kind: "slider",
        frame: {
          translation: mouth.frame.translation,
          rotation: AutoMovieEngineQuaternion.normalize(
            AutoMovieEngineQuaternion.multiply(mouth.frame.rotation, quarter),
          ),
          scale: mouth.frame.scale,
        },
        extent: null,
        travel: withdrawal,
      },
    ];
    return (travel: number): IAutoMovieAffordance[] => [
      ...fixed,
      {
        id: SLIDE,
        kind: "socket",
        frame: {
          translation: at(travel),
          rotation,
          scale: mouth.frame.scale,
        },
        extent: null,
      },
    ];
  };
}

/*
 * The named affordance of a prop, or a refusal naming the ones it has.
 */
function find(
  prop: IAutoMovieMotionHumanProp,
  id: string,
  axis: string,
): IAutoMovieAffordance {
  const found: IAutoMovieAffordance | undefined = prop.affordances?.find(
    (affordance: IAutoMovieAffordance): boolean => affordance.id === id,
  );
  if (found === undefined)
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis,
      value: id,
      feasible: {
        kind: "alternatives",
        values: (prop.affordances ?? []).map(
          (affordance: IAutoMovieAffordance): string => affordance.id,
        ),
      },
      reason: `${prop.subject} declares no affordance ${id}`,
      fix: `name one of ${prop.subject}'s affordances`,
    });
  return found;
}

/* The carrier socket a seated blade's frame coincides with. */
const SEAT: string = "sheathSeat";

/* The carrier socket a drawn blade's frame coincides with. */
const ENTRY: string = "sheathEntry";

/* The carrier's slider from the seat toward the entry, travel in metres. */
const SLIDER: string = "sheathSlider";

/* The carrier socket that rides the slider and guides the blade out. */
const SLIDE: string = "sheathSlide";

/*
 * The largest angle between the blade's tip direction and its +Y, radians: a
 * blade whose tip leaves its own axis by more cannot slide along the mouth's.
 */
const AXIS: number = 1e-6;
