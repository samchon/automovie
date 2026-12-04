import type { P2 } from "./P2";
import type { IEye } from "./IEye";
import { MEDIAL_CANTHUS_DROP_MM } from "./MEDIAL_CANTHUS_DROP_MM";

export function canthi(eye: IEye): [P2, P2] {
  const tilt: number = (eye.tilt * Math.PI) / 180;
  const half: number = (eye.length * Math.cos(tilt)) / 2;
  return [
    [-half, -MEDIAL_CANTHUS_DROP_MM],
    [half, -MEDIAL_CANTHUS_DROP_MM + eye.length * Math.sin(tilt)],
  ];
}
