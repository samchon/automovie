import { AutoMovieEngineGravity } from "../AutoMovieEngineGravity";
import { AIR_DENSITY } from "./AIR_DENSITY";

/** Prepare the quasi-steady air forces and pitching torque of a thin plate. */
export function preparePhysicalPropFlutterRate(
  chord: number,
  thickness: number,
  density: number,
): (
  x: number,
  y: number,
  pitch: number,
  omega: number,
) => preparePhysicalPropFlutterRate.IPhysicalPropFlutterAcceleration {
  // Andersen, Pesavento and Wang (2005), JFM 541:65–90, §6, equations
  // (6.1)–(6.7) and (6.11). Use the 1:14 calibration from table 4 and put
  // the circulation force through the centre as in the companion paper,
  // JFM 541:91–104, equations (4.4)–(4.6).
  const mass: number = density * thickness * chord;
  const addedX: number = (Math.PI / 4) * AIR_DENSITY * thickness ** 2;
  const addedY: number = (Math.PI / 4) * AIR_DENSITY * chord ** 2;
  const addedInertia: number =
    (Math.PI / 128) * AIR_DENSITY * (chord ** 2 - thickness ** 2) ** 2;
  const inertia: number = (mass * (chord ** 2 + thickness ** 2)) / 12 + addedInertia;
  const weight: number =
    (density - AIR_DENSITY) * thickness * chord * AutoMovieEngineGravity.STANDARD;
  const anisotropy: number = addedY - addedX;
  const halfChord: number = chord / 2;
  const rotationalLift: number = 0.55 * chord ** 2;
  const force: number = 0.5 * AIR_DENSITY * chord;
  const torque: number = AIR_DENSITY * halfChord ** 2;
  return (x: number, y: number, pitch: number, omega: number): preparePhysicalPropFlutterRate.IPhysicalPropFlutterAcceleration => {
    const sine: number = Math.sin(pitch);
    const cosine: number = Math.cos(pitch);
    const across: number = x * cosine + y * sine;
    const face: number = y * cosine - x * sine;
    const speed: number = Math.hypot(across, face);
    const circulation: number =
      rotationalLift * omega - (speed === 0 ? 0 : chord * across * face / speed);
    const lift: number = AIR_DENSITY * circulation;
    const drag: number =
      speed === 0 ? 0 : force * (0.08 * across ** 2 + 2 * face ** 2) / speed;
    const tangentRate: number =
      ((anisotropy * omega - lift) * face - weight * sine - drag * across) / (mass + addedX);
    const faceRate: number =
      ((anisotropy * omega + lift) * across - weight * cosine - drag * face) / (mass + addedY);
    return {
      x: tangentRate * cosine - faceRate * sine,
      y: tangentRate * sine + faceRate * cosine,
      pitch: (-anisotropy * across * face - torque * dragMoment(face, omega * halfChord)) / inertia,
    };
  };
}

export namespace preparePhysicalPropFlutterRate {
  /** Planar acceleration and pitch angular acceleration in world coordinates. */
  export interface IPhysicalPropFlutterAcceleration {
    x: number;
    y: number;
    pitch: number;
  }
}

/** Integrate the local pressure torque over a unit half-chord. */
function dragMoment(normalSpeed: number, tipSpeed: number): number {
  const magnitude: number = Math.abs(normalSpeed);
  if (magnitude >= Math.abs(tipSpeed))
    return (4 / 3) * magnitude * tipSpeed;
  // The local normal velocity changes sign inside the chord. Split at
  // that zero and integrate s |normalSpeed + tipSpeed*s| (normalSpeed + tipSpeed*s).
  const ratio: number = normalSpeed / tipSpeed;
  return tipSpeed * Math.abs(tipSpeed) * (0.5 + ratio ** 2 - ratio ** 4 / 6);
}
