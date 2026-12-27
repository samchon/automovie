import type { HumanLimbTape } from "./HumanLimbTape";
import type { IHumanLimbForm } from "./IHumanLimbForm";

/**
 * Millimetres that the skin before the bones goes out for one of the mean radius.
 *
 * ESTIMATE: from a body mass index under 30 to one of 40 and more the flesh before the tendon of the
 * quadriceps, the kneecap and the tuberosity grows by 3.2, 3.2 and 5.1 mm (Sajid Khan et al. 2025,
 * PMC12154961, table 3), and the radius of the knee by about 13 with the weight.
 */
const AHEAD: number = 0.3;
/** Places on the leg from which the flesh lies alike on all sides, and at which it ends over the kneecap. ESTIMATE: from the middle of the thigh to the upper border of the bone. */
const [FREE, HELD]: readonly [number, number] = [0.53, 0.957];

/**
 * Lay the flesh that a person has over the usual girth of a station.
 *
 * The share of the front and the proportion of a section hold for the bones and muscles of a person
 * of the usual weight. More flesh lies beside the bones and behind them, and little of it before the
 * kneecap and the shin. A section has the proportion of the person's sex, where the station states one.
 */
export function padHumanStation(
  station: IHumanLimbForm.IStation, body: Readonly<Partial<Record<HumanLimbTape, number>>> & { readonly stature: number; readonly sex?: "female" | "male" },
): IHumanLimbForm.IStation {
  const { girth, usual, front, side, sex }: IHumanLimbForm.IStation = station;
  const ratio: number = station.ratio * (sex && body.sex ? sex[body.sex] : 1);
  if (usual === undefined) return sex ? { ...station, ratio } : station;
  const radius: number = Object.entries(girth).reduce((sum, [tape, share]) => sum + share * body[tape as HumanLimbTape]!, 0) /
    (2 *
    Math.PI);
  const lean: number = usual * body.stature / (2 * Math.PI);
  const more: number = radius - lean;
  const depth: number = 2 * ratio / (1 + ratio) * lean;
  const ahead: number = 1 -
    (1 -
    AHEAD) * Math.min(1, Math.max(0, (station.place - FREE) / (HELD - FREE)));
  // What the front leaves goes to the other three sides alike, so the girth stays.
  const beside: number = (4 - ahead) / 3;
  const deeper: number = depth + (ahead + beside) / 2 * more;
  return {
    ...station,
    ratio: deeper / (2 / (1 + ratio) * lean + beside * more),
    front: (front * lean + depth + ahead * more - deeper) / radius,
    side: side * lean / radius,
  };
}
