import type { AutoMovieVector3Tuple } from "@automovie/interface";

import type { HumanGirthMiss } from "./HumanGirthMiss";
import type { IHumanGirths } from "./IHumanGirths";
import type { IHumanLimbAngles } from "./IHumanLimbAngles";
import type { IHumanLimbForm } from "./IHumanLimbForm";
import type { IHumanLimbRest } from "./IHumanLimbRest";
import type { IHumanLimbTube } from "./IHumanLimbTube";
import { fitHumanObliqueTapes } from "./fitHumanObliqueTapes";
import type { layHumanBack } from "./layHumanBack";
import { prepareHumanLimbFit } from "./prepareHumanLimbFit";
import { tapeHumanAcross } from "./tapeHumanAcross";

/**
 * Lay the skin of a form round one person's bones, with the person's girths. A station whose tape
 * lies across the bone while its section still leans gets the section that this tape asks for.
 *
 * @param joints Joints of the trunk or the limb, in millimetres.
 * @param front Direction that the front axis follows at the first bone.
 * @param miss Told of each girth that the skin does not reach.
 * @param line Way across the limb onto which a form with a lean turns its sections.
 * @param first The first station to fit, of those in the form. The skin before it is not to be read then.
 * @param earlier Where the fit of nearly the same form came to rest. This one starts there and comes to the same skin in fewer rounds.
 */
export function prepareHumanLimbTube(
  form: IHumanLimbForm, joints: readonly AutoMovieVector3Tuple[], front: AutoMovieVector3Tuple,
  body: Partial<IHumanGirths>, miss?: HumanGirthMiss, line?: AutoMovieVector3Tuple, guard: boolean = false, first: number = 0,
  earlier?: IHumanLimbRest, back?: layHumanBack.IArc,
): IHumanLimbTube {
  const places: number[] = [];
  const tapes = form.stations.flatMap(({ across, girth, place }) => {
    if (across === undefined) return [];
    places.push(place);
    const level = across === true ? place : across;
    return Object.entries(girth).map(([tape, share]) => ({
      tape, level, asked: share * (body[tape as keyof IHumanGirths] as number),
      read: (tube: IHumanLimbTube, missing: (turn: number) => void) =>
        tapeHumanAcross(tube, joints, level, missing),
    }));
  });
  if (!tapes.length)
    return prepareHumanLimbFit(form, body, miss, first, earlier, back)(joints, front, line, guard);
  const angles: IHumanLimbAngles = { swellings: form.swellings, columns: [] };
  // All stations carrying a share of a bone-square tape follow its
  // correction. A station with no such share keeps its original law.
  const tube = fitHumanObliqueTapes(tapes, (factors, rest, report) => {
    const stations = Object.keys(factors).length ? form.stations.map((station) => {
      const entries = Object.entries(station.girth);
      if (!entries.some(([name]) => factors[name] !== undefined)) return station;
      const girth = Object.fromEntries(entries.map(([name, share]) => [name, share * (factors[name] ?? 1)]));
      return { ...station, girth };
    }) : form.stations;
    return prepareHumanLimbFit({ ...form, stations }, body, report, first, rest, back, angles)(
      joints, front, line, guard,
    );
  }, miss, earlier);
  return { ...tube, tapes: places };
}
