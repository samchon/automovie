import type { AutoMovieEnginePlanarSupport } from "../../kinematics/AutoMovieEnginePlanarSupport";
import type { PlanarSupportBox } from "./PlanarSupportBox";
import { boundPlanarSupportCosine } from "./boundPlanarSupportCosine";

/** Exclude boxes that cannot close the proximal triangle above the floor. */
export function preparePlanarSupportBounds(
  props: AutoMovieEnginePlanarSupport.IProps,
  roundoff: number,
): (box: PlanarSupportBox) => boolean {
  const { first: upper, second: lower, third: middle, fourth: terminal } = props.links;
  const { first, second: firstTurn } = props.joints;
  const floor: number = props.floor - props.root.y;
  const contact: number = floor + (props.terminal.lift ?? 0);
  const reachCosine: AutoMovieEnginePlanarSupport.IBounds = magnitude(
    boundPlanarSupportCosine(multiply(firstTurn, 0.5)),
  );
  const ratio: number = Math.sqrt(upper.length) * Math.sqrt(lower.length);
  const difference: number = upper.length - lower.length;
  const near: number = Math.hypot(difference, ratio * (2 * reachCosine.minimum));
  const far: number = Math.hypot(difference, ratio * (2 * reachCosine.maximum));
  const second: AutoMovieEnginePlanarSupport.IBounds = add(first, firstTurn);
  const yReach: AutoMovieEnginePlanarSupport.IBounds = add(
    multiply(boundPlanarSupportCosine(first), -upper.length),
    multiply(boundPlanarSupportCosine(second), -lower.length),
  );
  const zReach: AutoMovieEnginePlanarSupport.IBounds = add(
    multiply(sine(first), upper.length),
    multiply(sine(second), lower.length),
  );

  return ({ z: z4, heading: fourth, turn }: PlanarSupportBox): boolean => {
    const third: AutoMovieEnginePlanarSupport.IBounds = add(fourth, multiply(turn, -1));
    const fourthCosine: AutoMovieEnginePlanarSupport.IBounds = boundPlanarSupportCosine(fourth);
    const fourthSine: AutoMovieEnginePlanarSupport.IBounds = sine(fourth);
    const thirdSine: AutoMovieEnginePlanarSupport.IBounds = sine(third);
    const shell: AutoMovieEnginePlanarSupport.IBounds = radial(terminal, fourthSine);
    const y3: AutoMovieEnginePlanarSupport.IBounds = {
      minimum: contact + shell.minimum + terminal.length * Math.max(0, fourthCosine.minimum),
      maximum: contact + shell.maximum + terminal.length * Math.max(0, fourthCosine.maximum),
    };
    const y2: AutoMovieEnginePlanarSupport.IBounds = add(
      y3,
      multiply(boundPlanarSupportCosine(third), middle.length),
    );
    if (Math.min(y2.maximum, y3.maximum) - radial(middle, thirdSine).minimum < floor - roundoff)
      return false;
    const z2: AutoMovieEnginePlanarSupport.IBounds = add(
      add(z4, multiply(fourthSine, -terminal.length)),
      multiply(thirdSine, -middle.length),
    );
    if (
      y2.minimum > yReach.maximum + roundoff || yReach.minimum > y2.maximum + roundoff ||
      z2.minimum > zReach.maximum + roundoff || zReach.minimum > z2.maximum + roundoff
    )
      return false;
    const yMagnitude: AutoMovieEnginePlanarSupport.IBounds = magnitude(y2);
    const zMagnitude: AutoMovieEnginePlanarSupport.IBounds = magnitude(z2);
    return (
      Math.hypot(yMagnitude.minimum, zMagnitude.minimum) <= far + roundoff &&
      Math.hypot(yMagnitude.maximum, zMagnitude.maximum) >= near - roundoff
    );
  };

  function sine(bounds: AutoMovieEnginePlanarSupport.IBounds): AutoMovieEnginePlanarSupport.IBounds {
    return boundPlanarSupportCosine(bounds, -Math.PI / 2);
  }

  function add(
    left: AutoMovieEnginePlanarSupport.IBounds,
    right: AutoMovieEnginePlanarSupport.IBounds,
  ): AutoMovieEnginePlanarSupport.IBounds {
    return { minimum: left.minimum + right.minimum, maximum: left.maximum + right.maximum };
  }

  function multiply(
    bounds: AutoMovieEnginePlanarSupport.IBounds,
    scalar: number,
  ): AutoMovieEnginePlanarSupport.IBounds {
    const a: number = bounds.minimum * scalar;
    const b: number = bounds.maximum * scalar;
    return { minimum: Math.min(a, b), maximum: Math.max(a, b) };
  }

  function magnitude(bounds: AutoMovieEnginePlanarSupport.IBounds): AutoMovieEnginePlanarSupport.IBounds {
    const a: number = Math.abs(bounds.minimum);
    const b: number = Math.abs(bounds.maximum);
    return {
      minimum: bounds.minimum <= 0 && bounds.maximum >= 0 ? 0 : Math.min(a, b),
      maximum: Math.max(a, b),
    };
  }

  function radial(
    link: AutoMovieEnginePlanarSupport.ILink,
    sines: AutoMovieEnginePlanarSupport.IBounds,
  ): AutoMovieEnginePlanarSupport.IBounds {
    return link.type === "capsule"
      ? { minimum: link.radius, maximum: link.radius }
      : multiply(magnitude(sines), link.radius);
  }
}
