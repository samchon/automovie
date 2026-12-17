import type { IMotionDemand } from "./IMotionDemand";
import type { IMotionDemandOperation } from "./IMotionDemandOperation";
import type { IMotionDemandProjection } from "./IMotionDemandProjection";

/**
 * Lower projections within one binding. The bound applies to all channels
 * together. It bounds retained samples, not bytes. For example, the numeric
 * fields alone of 2048 eight-double frame samples use 128 KiB.
 * Eviction only repeats pure work. Neither time nor the number of reads is
 * limited. No projection may retain a prior binding or another channel's data.
 */
export function prepareMotionDemand(): IMotionDemand {
  type Key = number | "-0";
  type Channel<Value> = { values?: Map<Key, Value> };
  const channels: Set<Channel<unknown>> = new Set();
  let retained: number = 0;
  let active: boolean = true;
  return { sample, close };

  function close(): void {
    active = false;
    for (const channel of channels) delete channel.values;
    channels.clear();
  }

  function sample<Value>(
    operation: IMotionDemandOperation<Value>,
  ): IMotionDemandProjection<Value> {
    const { read }: IMotionDemandOperation<Value> = operation;
    if (!active || operation.type === "live") return { read, offer: ignore };
    const copy: ((value: Value) => Value) | undefined =
      operation.type === "snapshot" ? operation.copy : undefined;
    const channel: Channel<Value> = { values: new Map() };
    channels.add(channel);
    return { read: evaluate, offer };

    function evaluate(at: number): Value {
      if (!active || !Number.isFinite(at)) return read(at);
      const values: Map<Key, Value> = channel.values!;
      const key: Key = Object.is(at, -0) ? "-0" : at;
      const existing: Value | undefined = values.get(key);
      if (existing !== undefined || values.has(key))
        return copy === undefined ? existing! : copy(existing!);
      const value: Value = read(at);
      // A producer may close the admission or seed a sibling while running.
      offer(at, value);
      return copy === undefined ? value : copy(value);
    }

    function offer(at: number, value: Value): void {
      if (!active || !Number.isFinite(at)) return;
      const values: Map<Key, Value> = channel.values!;
      const key: Key = Object.is(at, -0) ? "-0" : at;
      if (values.has(key)) return;
      const stored: Value = copy === undefined ? value : copy(value);
      // Copying a borrowed value can observe an accessor which closes the
      // admission or offers this same result first.
      if (!active || values.has(key)) return;
      if (retained === 2048) {
        for (const storedChannel of channels) storedChannel.values!.clear();
        retained = 0;
      }
      values.set(key, stored);
      ++retained;
    }
  }

  function ignore(): void {}
}
