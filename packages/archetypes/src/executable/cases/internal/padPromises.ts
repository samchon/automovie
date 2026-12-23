import type { IArchetypePromise } from "../IArchetypePromise";

/**
 * The promises of a place a finger presses on a moving part: it looks out of the
 * part and lies on its outer face. Kept in the driven state too, they say that
 * the place moves with the part and not with the housing.
 *
 * @param site The pressed place's id.
 * @param part The moving part.
 * @param axis The model axis the face looks along.
 * @param end The end of that axis the face looks to.
 * @param hollow How far the face lies inside the part's outermost point, metres.
 */
export function padPromises(
  site: string,
  part: string,
  axis: "x" | "y" | "z",
  end: "min" | "max",
  hollow: number = 0,
): IArchetypePromise[] {
  return [
    {
      name: `${site} looks out of ${part}`,
      read: { type: "angle", from: { site, axis: "y" }, to: axis },
      equals: end === "max" ? 0 : 180,
      within: 1e-6,
    },
    {
      name: `${site} lies on the face of ${part}`,
      read: {
        type: "distance",
        from: { parts: [part], align: { [axis]: end } },
        to: { site },
        along: axis,
      },
      equals: end === "max" ? -hollow : hollow,
      within: 1e-9,
    },
  ];
}
