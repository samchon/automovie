import {
  AutoMovieGeometryMath as M,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionCourseJet,
  IAutoMovieMotionFrameSample,
} from "@automovie/interface";

// c86e551ac2 jetPrepare. The settled stroke starts at the fixed point of
// constant thrust followed by a quadratic coast. Only reversal breaks periodicity.
export function prepareJet(source: IAutoMovieMotionCourseJet) {
  const { radius, depth, opening, mass, drag, period, closing, density = 1000, count, start,
    contraction, refill, reverseAt = count } = source;
  const end = start + count * period;
  if (![radius, depth, opening, mass, drag, period, density, V.length(source.direction)]
      .every((v) => v > 0 && Number.isFinite(v)) ||
      ![start, end, ...Object.values(source.origin)].every(Number.isFinite) ||
      !(closing >= 0 &&
        closing <= 1 &&
        contraction > 0 &&
        contraction < 1 &&
        refill > 0 &&
        contraction + refill <= 1) ||
      !Number.isSafeInteger(count) || count < 1 || !Number.isSafeInteger(reverseAt) ||
      reverseAt < 1 || (source.reverseAt !== undefined &&
        reverseAt >= count)) return null;
  const direction = V.normalize(source.direction);
  const rotation = M.rotationBetween({ x: 0, y: 0, z: 1 }, direction);
  const power = period * contraction;
  const glide = period - power;
  const flow = (2 * Math.PI /
    3) * radius ** 2 * depth * (closing *
    (2 -
    closing)) /
    power;
  const thrust = density * flow ** 2 / (Math.PI * opening ** 2 * mass);
  const terminal = Math.sqrt(thrust / drag);
  const rate = terminal * drag;
  const law = { drag, rate, terminal, power, thrust };
  const tangent = Math.tanh(rate * power);
  const resistance = rate * glide;
  const linear = resistance * tangent;
  const inlet = tangent === 0 ? 0 : 2 * tangent /
    (linear + Math.hypot(linear, 2 * Math.sqrt(tangent * (tangent + resistance))));
  function stroke(entry: number, position: number): IStroke {
    const stop = entry < 0 ? Math.atan(-entry) / rate : 0;
    const brake = entry < 0 ? -Math.log1p(entry ** 2) / (2 * drag) : 0;
    const pulse = { entry, stop, brake, position, speed: 0, distance: 0 };
    const exit = powered(law, pulse, power);
    return { ...pulse, ...exit };
  }
  const settled = stroke(inlet, 0);
  const stride = settled.distance + coast(law, settled, glide).distance;
  let finish = reverseAt * stride;
  const reversed: IStroke[] = [];
  if (terminal > 0) {
    let entry = -inlet;
    for (let i = reverseAt; i < count; ++i) {
      const pulse = stroke(entry, finish);
      reversed.push(pulse);
      const exit = coast(law, pulse, glide);
      finish -= pulse.distance + exit.distance;
      entry = exit.speed / terminal;
    }
  }
  if (
    ![rate, thrust, terminal, stride, finish, rate * period].every(Number.isFinite)
  )
    return null;
  return {
    law,
    start,
    end,
    period,
    count,
    reverseAt,
    settled,
    reversed,
    stride,
    finish,
    direction,
    rotation,
    origin: { ...source.origin },
  };
}

interface IStroke {
  entry: number;
  stop: number;
  brake: number;
  speed: number;
  distance: number;
  position: number;
}

interface ILaw {
  drag: number;
  rate: number;
  terminal: number;
  power: number;
  thrust: number;
}

function powered(
  { rate, terminal, drag }: ILaw,
  pulse: IStroke,
  seconds: number,
) {
  const { entry, stop, brake } = pulse;
  if (seconds < stop) {
    const q = rate * seconds;
    const rise = Math.tan(q);
    return {
      distance: -Math.log1p(-2 * Math.sin(q / 2) ** 2 - entry * Math.sin(q)) / drag,
      speed: terminal * (entry + rise) / (1 - entry * rise),
    };
  }
  const x = rate * (seconds - stop);
  const rise = Math.tanh(x);
  const logCosh = x < 20
    ? Math.log1p(Math.sinh(x) ** 2) / 2
    : x + Math.log1p(Math.exp(-2 * x)) - Math.LN2;
  const initial = Math.max(entry, 0);
  return {
    distance: brake + (logCosh + Math.log1p(initial * rise)) / drag,
    speed: terminal * (initial + rise) / (1 + initial * rise),
  };
}

function coast({ drag }: ILaw, { speed }: IStroke, seconds: number) {
  const loss = drag * Math.abs(speed) * seconds;
  return {
    distance: Math.sign(speed) * Math.log1p(loss) / drag,
    speed: speed / (1 + loss),
  };
}

export namespace prepareJet {
  export type IPlan = NonNullable<ReturnType<typeof prepareJet>>;

  export function frame(
    plan: IPlan,
    time: number,
  ): IAutoMovieMotionFrameSample {
    const { start, end, count, period, reverseAt, direction, law } = plan;
    let distance = time >= end ? plan.finish : 0;
    let speed = 0;
    let acceleration = 0;
    if (time >= start && time < end) {
      let k = Math.min(count - 1, Math.floor((time - start) / period));
      // Compare authored boundaries directly when division rounds across a seam.
      if (start + k * period > time) --k;
      else if (start + (k + 1) * period <= time) ++k;
      const begin = start + k * period;
      const reverse = k >= reverseAt && law.terminal > 0;
      const pulse = reverse ? plan.reversed[k - reverseAt]! : plan.settled;
      const sign = reverse ? -1 : 1;
      const cutoff = begin + law.power;
      const active = time < cutoff;
      const state = active
        ? powered(law, pulse, time - begin)
        : coast(law, pulse, time - cutoff);
      distance = (reverse ? pulse.position : k * plan.stride) +
        sign * (active ? state.distance : pulse.distance + state.distance);
      speed = sign * state.speed;
      acceleration =
        (active ? sign * law.thrust : 0) - law.drag * Math.abs(speed) * speed;
    }
    return {
      transform: {
        position: V.addScaled(plan.origin, direction, distance),
        rotation: { ...plan.rotation },
      },
      velocity: V.scale(direction, speed),
      acceleration: V.scale(direction, acceleration),
      angularVelocity: { x: 0, y: 0, z: 0 },
    };
  }
}
