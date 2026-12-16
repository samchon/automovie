import type { IHumanTrunkAxis } from "../../trunk-connections/trunk-length/IHumanTrunkAxis";
import type { IHumanTrunkLengthParams } from "../../trunk-connections/trunk-length/IHumanTrunkLengthParams";
import { measureHumanTrunkAxis } from "../../trunk-connections/trunk-length/measureHumanTrunkAxis";
import { humanF1PlacementFrame } from "../f1-placement/humanF1PlacementFrame";
import { humanF1PlacementPoint } from "../f1-placement/humanF1PlacementPoint";

const {
  hipStationMm,
  suprasternaleStationMm,
  bitragionStationMm,
  endStationMm,
}: IHumanTrunkAxis = measureHumanTrunkAxis(
  humanF1PlacementPoint("axisFloor"),
  humanF1PlacementPoint("axisCrown"),
  humanF1PlacementFrame("pelvis").origin,
  humanF1PlacementFrame("thorax").origin,
  humanF1PlacementFrame("head").origin,
);

/**
 * F1 specimen parameter preset for trunk, neck, and cranial-vault axial length
 * mapping and oblique neck-top reliefs.
 *
 * Basis and provenance:
 * - `anchors` (`Source`): ANSUR II women (n = 1,986) linear regressions of
 *   landmark heights above trochanterion on trochanterion-to-suprasternale
 *   length (`docs/sources/ansur-ii-trunk-ratios.md`).
 * - `hipStationMm`, `suprasternaleStationMm`, `bitragionStationMm`,
 *   `endStationMm` (`Derived` from `Own` F1 reference skeletal datums).
 * - `windowMm = 20` (`ESTIMATE`): matches 12.5-20.7 mm ANSUR II landmark
 *   residual SD while staying under half the minimum 63.8 mm inter-anchor gap.
 * - `vaultStationMm = 845` (`Own` / `ESTIMATE`): clears F1's ear (820.7 mm)
 *   and nose band (801.2 mm) so facial features stay rigid under vault stretch.
 * - `neckTop` (`Own` / `ESTIMATE`): menton 703 mm, sub-auricular side 755 mm
 *   (16 mm under F1's lowest helix point at 771.2 mm), occiput at bitragion,
 *   ear flat band `[80 deg, 100 deg]`.
 * - `reliefStationSpacingMm = 4`, `reliefPhaseSpacingRad = 5 deg` (`ESTIMATE`).
 *
 * Provisional status: single-specimen / female-only starting preset to be
 * superseded by sex- and stature-dependent multi-subject skeletal calibration.
 */
export const HUMAN_F1_TRUNK_LENGTH_PARAMS: IHumanTrunkLengthParams = {
  hipStationMm,
  suprasternaleStationMm,
  bitragionStationMm,
  endStationMm,
  vaultStationMm: 845,
  windowMm: 20,
  anchors: [
    { name: "iliocristale", share: 0.3105, slope: 0.4627 },
    { name: "tenth rib", share: 0.4355, slope: 0.5719 },
    { name: "chest point", share: 0.6737, slope: 0.7247 },
    { name: "axilla", share: 0.8128, slope: 0.8848 },
  ],
  neckTop: {
    front: 703,
    side: 755,
    back: bitragionStationMm,
    flat: [(80 * Math.PI) / 180, (100 * Math.PI) / 180],
  },
  reliefStationSpacingMm: 4,
  reliefPhaseSpacingRad: (5 * Math.PI) / 180,
};
