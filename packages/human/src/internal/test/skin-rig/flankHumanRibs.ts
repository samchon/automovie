import { AutoMovieGeometryIllinois } from "@automovie/geometry";
import type { AutoMovieVector3Tuple, IAutoMovieHumanBodyMeasures } from "@automovie/interface";
import assert from "node:assert/strict";

import type { IHumanChinFloor } from "../../profile-loft/face/IHumanChinFloor";
import { layHumanTrunk } from "../../profile-loft/limb/layHumanTrunk";

/**
 * How far the breasts and the latissimus of a person reach beyond the ribs, both sides together, by the height of a level tape.
 *
 * The finished skin does not show where the ribs end, so the law's own muscles and breasts tell it, and
 * `readHumanSkinMeasures` leaves them out of the drawn breadth. Ribs of a wrong breadth still show there as they are.
 *
 * @param joints Joints in millimetres, left, up and forward.
 * @returns Millimetres at a height up to the bust, below which the sections are level.
 */
export function flankHumanRibs(
  joints: Readonly<Record<string, AutoMovieVector3Tuple>>, stated: IAutoMovieHumanBodyMeasures, floor?: Pick<IHumanChinFloor, "way" | "end">,
): (height: number) => number {
  const { form, tube } = layHumanTrunk(joints, stated, [], undefined, floor);
  const [waist, notch]: number[] = [
    form.stations.find(({ section }) => section === "waist")!.place,
    form.stations.find(({ level }) => level === "suprasternale")!.place,
  ];
  return (height) => {
    const place: number | null = AutoMovieGeometryIllinois.root((one) => tube.at(one, 90)[1] - height, waist!, notch!, 1e-6, 60);
    assert.ok(place !== null && tube.ribs, `No ribs at ${height} mm.`);
    const across: number[] = Array.from({ length: 360 }, (_, turn) => tube.at(place, turn)[0]);
    return Math.max(...across) - Math.min(...across) - tube.ribs(place);
  };
}
