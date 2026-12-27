import { HUMAN_MEASURE_PLANES } from "../../measure-landmarks/HUMAN_MEASURE_PLANES";
import { sliceHumanSkin } from "../../profile-loft/limb/sliceHumanSkin";
import { tapeHumanPoints } from "../../profile-loft/limb/tapeHumanPoints";
import type { IHumanTestBody } from "./IHumanTestBody";
import type { IHumanTestLeg } from "./IHumanTestLeg";

type ISection = IHumanTestLeg.ISection;

/** Length of an outline on each side of a level over which its slope is taken, in millimetres. */
const SPAN: number = 10;
/** Turns that each outline tells. */
const TOLD: number = 3;

/** Read the left leg of a body before its parts are joined. */
export function readHumanTestLeg({ joints, body, sketches: { leg, trunk } }: IHumanTestBody): IHumanTestLeg {
  const [knee, ankle]: [number, number] = [joints.leftLowerLeg![1], joints.leftFoot![1]];
  const [crotch, fold, kneecap]: readonly number[] = ([HUMAN_MEASURE_PLANES.inseam, HUMAN_MEASURE_PLANES.thighCircumference, HUMAN_MEASURE_PLANES.kneeCircumference] as const)
    .map((plane) => plane({ joints }, body).point[1]);
  const sections: ISection[] = Array.from({ length: Math.floor(Math.max(body.glutealFurrowHeight, crotch!) + 2 * SPAN - ankle) }, (_, i) => {
    const points = sliceHumanSkin(ankle + i, [leg!.rows], []);
    const [across, along]: [number[], number[]] = [points.map(([x]) => x), points.map(([, z]) => z)];
    return {
      level: ankle + i, girth: tapeHumanPoints(points), outside: Math.max(...across), inside: Math.min(...across),
      front: Math.max(...along), back: Math.min(...along),
    };
  });
  const near = (level: number): ISection => sections.reduce((best, one) => (Math.abs(one.level - level) < Math.abs(best.level - level) ? one : best));
  const inShank = (low: number, high: number): readonly ISection[] =>
    sections.filter(({ level }) => level >= ankle + low * (knee - ankle) && level <= ankle + high * (knee - ankle));
  const calf: ISection = inShank(0.4, 0.9).reduce((far, one) => (one.girth > far.girth ? one : far));
  const size = (name: string, asked: number, drawn: number): IHumanTestLeg.ISize => ({ name, asked, drawn });
  const turnsOf = (line: IHumanTestLeg.Line): readonly IHumanTestLeg.ITurn[] => {
    const told: IHumanTestLeg.ITurn[] = [];
    const turns: IHumanTestLeg.ITurn[] = sections.slice(SPAN, -SPAN).map(({ level, [line]: at }, i) => ({
      level, change: (sections[i + 2 * SPAN]![line] - 2 * at + sections[i]![line]) / SPAN,
    })).filter(({ level }) => level < body.glutealFurrowHeight).sort((a, b) => Math.abs(b.change) - Math.abs(a.change));
    // Neighbouring levels tell of one turn.
    for (const turn of turns)
      if (told.length < TOLD && told.every(({ level }) => Math.abs(level - turn.level) > 2 * SPAN)) told.push(turn);
    return told;
  };
  return {
    sections,
    sizes: [
      size("thighCircumference", body.thighCircumference, near(fold!).girth),
      size("kneeCircumference", body.kneeCircumference, near(kneecap!).girth),
      size("calfCircumference", body.calfCircumference, calf.girth),
      size("calfHeight", body.calfHeight, calf.level),
      size("ankleCircumference", body.ankleCircumference, Math.min(...inShank(0, 0.5).map(({ girth }) => girth))),
      // The floor of the trunk closes the way between the thighs, or they meet below it.
      size("crotch height", crotch!, Math.min(
        ...trunk!.rows.flat().map(([, y]) => y), ...sections.filter(({ inside, level }) => inside <= 0 && level > knee).map(({ level }) => level))),
    ],
    turns: { outside: turnsOf("outside"), inside: turnsOf("inside"), front: turnsOf("front"), back: turnsOf("back") },
  };
}
