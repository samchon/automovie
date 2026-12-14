import type { IAutoMovieContactReceipt } from "@automovie/interface";

/** Whether an identified collider is a limb's patch collider on a body. */
export function ownsPhysicalSupportCollector(
  body: string,
  patches: ReadonlySet<string>,
  identity: IAutoMovieContactReceipt["a"] | undefined,
): boolean {
  return (
    identity !== undefined &&
    identity.body === body &&
    patches.has(identity.bone)
  );
}
