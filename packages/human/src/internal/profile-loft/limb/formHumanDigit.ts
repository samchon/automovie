import type { IHumanDigitForm } from "./IHumanDigitForm";
import type { IHumanDigitTraits } from "./IHumanDigitTraits";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/** Form of one digit out of the skin that its row of digits shares. */
export function formHumanDigit(
  shared: IHumanLimbForm, { girth: size, ratio: depth = 1, front: ahead = 0, ...digit }: IHumanDigitTraits,
): IHumanDigitForm {
  return {
    ...digit,
    skin: {
      ...shared,
      stations: shared.stations.map((station) => ({
        ...station,
        girth: Object.fromEntries(
          Object.entries(station.girth).map(([tape, share]) => [
            tape,
            share * size,
          ]),
        ),
        ratio: station.ratio * depth,
        front: station.front + ahead,
      })),
    },
  };
}
