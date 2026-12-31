import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Take the levels of a trunk's form to other places, upwards.
 *
 * Sections, soft parts and ends between two levels keep their share of the way, and nothing
 * moves from the last level on. A place before the first level counts to the first stretch.
 * Bones stay with the joints.
 *
 * @param from Places of the levels in the form, rising.
 * @param to Where they go, rising. The last level stays.
 */
export function carryHumanForm(
  form: IHumanLimbForm,
  from: readonly number[],
  to: readonly number[],
): IHumanLimbForm {
  const { hip, breast, reach } = form;
  const end: number = from.at(-1)!;
  // The fold belongs to the bust. A high waist shortens the abdomen,
  // but only shortens the lower pole if it would reach the waist.
  if (breast) {
    const i = from.indexOf(breast.place);
    const fold = breast.place - breast.fold;
    if (i > 0 && fold > from[i - 1]! && to[i]! - breast.fold > to[i - 1]!) {
      from = [...from.slice(0, i), fold, ...from.slice(i)];
      to = [...to.slice(0, i), to[i]! - breast.fold, ...to.slice(i)];
    }
  }
  const carry = (place: number): number => {
    if (place >= end) return place;
    const i: number = Math.max(0, from.findIndex((level) => place < level) - 1);
    return to[i]! +
      (to[i +
      1]! -
      to[i]!) * (place -
      from[i]!) / (from[i +
      1]! -
      from[i]!);
  };
  // Carry both ends of the lower pole. Moving the point alone leaves the fold across the rib tape
  // when the waist rises or the bust descends.
  const bust = breast && carry(breast.place);
  return {
    ...form,
    ...(hip && { hip: { crotch: carry(hip.crotch), seat: carry(hip.seat), highHip: carry(hip.highHip), waist: carry(hip.waist), end: carry(hip.end) } }),
    ...(breast && bust !== undefined && { breast: { ...breast, place: bust, fold: bust - carry(breast.place - breast.fold) } }),
    stations: form.stations.map((station) =>
      station.place >= end ? station : { ...station, place: carry(station.place) }),
    swellings: Object.fromEntries(Object.entries(form.swellings).map((
      [name, swelling],
    ) => {
      // The trochanter belongs to the femur. A change of the soft seat or waist
      // cannot move it relative to the hip joint. A belly can straddle the end.
      if (swelling.tissue === "bone" || (!swelling.abdomen && swelling.place >= end))
        return [name, swelling];
      const place = carry(swelling.place);
      // Keep each belly between its intersections as the hip and ribs
      // move. Either end may cross a different interval from the centre.
      return [name, {
        ...swelling, place,
        ...(swelling.abdomen && {
          above: place - carry(swelling.place - swelling.above),
          below: carry(swelling.place + swelling.below) - place,
        }),
      }];
    })),
    reach: {
      ...reach, from: carry(reach.from), root: carry(reach.root),
      ...(reach.round && { round: reach.round.map((end) => ({ ...end, from: carry(end.from), to: carry(end.to) })) }),
      ...(reach.level && { level: { until: carry(reach.level.until), turned: carry(reach.level.turned) } }),
    },
  };
}
