import type { IObjectPart } from "./IObjectPart";

/**
 * The sizes of an object: the author's where stated, and the reference's elsewhere.
 *
 * The reference mass was weighed at the reference sizes. So it holds only while the author
 * changes none of them, and any other object weighs by its matter unless `kg` states it.
 *
 * @param reference The sizes of the reference object, metres, with its `mass`, kilograms.
 * @param params The author's own sizes and mass.
 * @param changes What else would change the mass where it is defined, such as another matter.
 */
export function ownSizes<
  Reference extends Readonly<Record<string, IObjectPart.Measure>>,
  Mass extends IObjectPart.Measure = number,
>(
  reference: Reference & { readonly mass?: Mass },
  params: Readonly<Partial<Record<keyof Reference, IObjectPart.Measure>>> & {
    readonly kg?: number;
  },
  changes: readonly unknown[] = [],
): {
  readonly size: { readonly [Key in keyof Reference]: IObjectPart.Measure };
  readonly kg: number | Mass | undefined;
} {
  const size: Partial<Record<keyof Reference, IObjectPart.Measure>> = {};
  let same: boolean = changes.every((change) => change === undefined);
  for (const key of Object.keys(reference) as (keyof Reference)[]) {
    const own: IObjectPart.Measure | undefined = params[key];
    if (own !== undefined && own !== reference[key]) same = false;
    size[key] = own ?? reference[key];
  }
  return {
    size: size as { readonly [Key in keyof Reference]: IObjectPart.Measure },
    kg: params.kg ?? (same ? reference.mass : undefined),
  };
}
