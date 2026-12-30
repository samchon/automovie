/**
 * Run an act and list what it asked one function of the host, call by call.
 *
 * A step of an algorithm that asks the host a known number of times is counted here
 * without a counter in it. The function answers as always, and stands again behind the act.
 *
 * @param owner The object of the host that has the function itself.
 * @param name The name of the function.
 */
export function watchHost<Answer>(
  owner: watchHost.Owner,
  name: string,
  act: () => Answer,
): watchHost.IWatched<Answer> {
  const own: PropertyDescriptor | undefined = Object.getOwnPropertyDescriptor(
    owner,
    name,
  );
  if (typeof own?.value !== "function")
    throw new Error(`The host has no function ${name} there.`);
  const answer = own.value as (...values: unknown[]) => unknown;
  const calls: (readonly unknown[])[] = [];
  Object.defineProperty(owner, name, {
    ...own,
    value(this: unknown, ...values: unknown[]): unknown {
      // Recording Array.prototype.push must not call the watched method.
      calls[calls.length] = values;
      return Reflect.apply(answer, this, values);
    },
  });
  try {
    return { value: act(), calls };
  } finally {
    Object.defineProperty(owner, name, own);
  }
}

export namespace watchHost {
  /** What the host itself has. No module of the workspace can be watched. */
  export type Owner =
    | typeof Object
    | typeof Math
    | typeof Number
    | typeof Array.prototype
    | typeof DataView.prototype
    | typeof Float64Array.prototype
    | typeof Map.prototype
    | typeof Set.prototype;

  /** What an act answered and asked. */
  export interface IWatched<Answer> {
    /** What the act returned. */
    readonly value: Answer;

    /** The arguments of each call, in order. */
    readonly calls: readonly (readonly unknown[])[];
  }
}
