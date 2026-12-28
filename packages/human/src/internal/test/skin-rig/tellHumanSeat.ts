/**
 * Print the seat, the groin and the outer hip of one person as heights of the skin, before its parts are joined.
 *
 * Run from packages/human with
 * `node scripts/source.ts src/internal/test/skin-rig/tellHumanSeat.ts averageMan buttock.height=0.25,mons.below=0.3 leg.rectusFemoris.width=70`.
 * The first argument names a person of `HUMAN_TEST_PEOPLE`. Each other one changes the forms, for a comparison with the drawn ones in
 * its own process: a swelling by name, a station by index or the first end as `round` of the trunk, and of the leg after `leg.`. No
 * picture is drawn.
 */
import { AutoMovieGeometryMath } from "@automovie/geometry";

import { HUMAN_CAST } from "../../../executable/capture/people/HUMAN_CAST";
import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { HUMAN_LEG_FORM } from "../../profile-loft/limb/HUMAN_LEG_FORM";
import { HUMAN_TRUNK_FORM } from "../../profile-loft/limb/HUMAN_TRUNK_FORM";
import { HUMAN_TEST_PEOPLE } from "../people/HUMAN_TEST_PEOPLE";
import type { IHumanTestBody } from "./IHumanTestBody";
import { drawHumanTestBody } from "./drawHumanTestBody";
import { readHumanOutlineRadii } from "./readHumanOutlineRadii";
import { readHumanSkinLevel } from "./readHumanSkinLevel";

/** Ways from the middle of the body in millimetres at which the skin is read. */
const COLUMNS: readonly number[] = [0, 5, 10, 20, 30, 45, 60, 75, 90, 105, 120, 135, 150];
/** Way from one level to the next in millimetres. */
const ROW: number = 13;

/** Change one number of a form. The process ends with the printing. */
function change(edit: string): void {
  const [path, value] = edit.split("=") as [string, string];
  const keys: string[] = path.split(".");
  const form = keys[0] === "leg" ? HUMAN_LEG_FORM : HUMAN_TRUNK_FORM;
  const [name, field] = keys.slice(-2) as [string, string];
  const swellings = form.swellings as Record<string, unknown>;
  const row = (/^\d+$/u.test(name)
    ? form.stations[Number(name)]
    : name === "round" ? form.reach.round?.[0] : (swellings[name] ??= { ...NEW })) as Record<string, number> | undefined;
  if (!row) throw new Error(`No station ${name}`);
  row[field] = Number(value);
}

/** A mark that the form does not have yet starts as fat on both sides, and the edits give it its place and size. */
const NEW = { tissue: "fat", paired: true } as const;

function main([person = "averageWoman", ...edits]: readonly string[]): void {
  edits.flatMap((edit) => edit.split(",")).forEach(change);
  const params = HUMAN_TEST_PEOPLE[person as keyof typeof HUMAN_TEST_PEOPLE]?.params ?? HUMAN_CAST[person]?.parameters;
  if (!params) throw new Error(`Unknown person ${person}`);
  const { body, joints, sketches: { trunk, leg } }: IHumanTestBody = drawHumanTestBody(params, undefined, "leg");
  const seat: number = body.buttockHeight;
  const fold: number = HUMAN_MEASURE_PLANES.thighCircumference({ joints }, body).point[1];
  console.log(`${person} ${edits.join(" ")}: seat ${seat.toFixed(0)}, fold ${fold.toFixed(0)}, crotch ${(joints.leftFoot![1] + body.inseam).toFixed(0)}, half breadth ${(body.hipBreadth / 2).toFixed(0)}, depth ${body.buttockDepth.toFixed(0)}`);
  const levels: number[] = Array.from({ length: 26 }, (_, i) => seat + 15 * ROW - i * ROW);
  const read = levels.map((level) => ({ level, ...readHumanSkinLevel([trunk!.rows, leg!.rows], level) }));
  for (const [side, title] of [[0, "behind"], [1, "in front"]] as const) {
    console.log(`${title}: height over the seat and outermost skin | skin at ${COLUMNS.join(" ")} mm from the middle`);
    for (const { level, outside, at } of read)
      console.log(`${(level - seat).toFixed(0).padStart(5)} ${outside.toFixed(1).padStart(6)} | ${COLUMNS.map((column) => {
        const along: number = at(column)[side];
        return (Math.abs(along) < Infinity ? along.toFixed(0) : "-").padStart(5);
      }).join("")}`);
  }
  console.log("behind, the trunk and the thigh each alone: height over the seat | skin at the same ways from the middle");
  for (const level of levels) {
    const alone = [trunk!.rows, leg!.rows].map((rows) => readHumanSkinLevel([rows], level).at);
    console.log(`${(level - seat).toFixed(0).padStart(5)} | ${COLUMNS.slice(0, 8).map((column) => alone.map((at) => {
      const along: number = at(column)[0];
      return Math.abs(along) < Infinity ? along.toFixed(0) : "-";
    }).join("/").padStart(8)).join("")}`);
  }
  console.log("lean of the skin in degrees, behind and in front: height over the seat | at 45, 75, 105 and 135 mm from the middle");
  for (let height: number = 24; height > -28; height -= 4) {
    const [upper, lower] = [2, -2].map((off) => readHumanSkinLevel([trunk!.rows, leg!.rows], seat + height + off));
    console.log(`${height.toFixed(0).padStart(5)} | ${[45, 75, 105, 135].map((column) => [0, 1].map((side) =>
      (AutoMovieGeometryMath.atan2(upper!.at(column)[side]! - lower!.at(column)[side]!, 4) * 180 / Math.PI).toFixed(1)).join("/").padStart(12)).join("")}`);
  }
  console.log("rows of the thigh beside the seat: height over it | its points beside the cleft, in millimetres left and forward");
  for (const row of leg!.rows.filter(([point]) => Math.abs(point![1] - seat) < 3 * ROW))
    console.log(`${(row[0]![1] - seat).toFixed(1).padStart(6)} | ${row.filter(([left, , ahead]) => left < 60 && ahead < 40).map(([left, , ahead]) => `${left.toFixed(0)} ${ahead.toFixed(0)}`).join(", ")}`);
  console.log("sharpest turns of the thigh under the fold: height over the seat | radius against the least of an ellipse as broad and deep, at mm left and forward");
  for (const row of leg!.rows.filter(([point]) => point![1] < fold && point![1] > (fold + joints.leftLowerLeg![1]) / 2)) {
    const { ellipse, radii } = readHumanOutlineRadii(row);
    console.log(`${(row[0]![1] - seat).toFixed(0).padStart(5)} | ${radii.map((radius, i) => [radius / ellipse, row[i]!] as const).sort((a, b) => a[0] - b[0]).slice(0, 6)
      .map(([share, [left, , ahead]]) => `${share.toFixed(2)} at ${left.toFixed(0)} ${ahead.toFixed(0)}`).join(", ")}`);
  }
}

main(process.argv.slice(2));
