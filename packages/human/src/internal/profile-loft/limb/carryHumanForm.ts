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
  const carry = (place: number): number => {
    if (place >= from.at(-1)!) return place;
    const i: number = Math.max(0, from.findIndex((level) => place < level) - 1);
    return to[i]! +
      (to[i +
      1]! -
      to[i]!) * (place -
      from[i]!) / (from[i +
      1]! -
      from[i]!);
  };
  return {
    ...form,
    ...(hip && { hip: { crotch: carry(hip.crotch), seat: carry(hip.seat), highHip: carry(hip.highHip), waist: carry(hip.waist), end: carry(hip.end) } }),
    ...(breast && { breast: { ...breast, place: carry(breast.place) } }),
    stations: form.stations.map((station) => ({ ...station, place: carry(station.place) })),
    swellings: Object.fromEntries(Object.entries(form.swellings).map((
      [name, swelling],
    ) => {
      // Thoracic and shoulder bones stay with the spine joints; pelvic bones (such as the
      // greater trochanter below the seat) move with the person's hip levels.
      if (swelling.tissue === "bone" && (!hip || swelling.place >= hip.waist))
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
