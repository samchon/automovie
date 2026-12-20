import type { IAutoMovieMeasureTextureStorage } from "@automovie/interface";

export function measureTextureStorage(
  props: IAutoMovieMeasureTextureStorage.IProps,
): number | null {
  if (
    props.width <= 0 ||
    props.height <= 0 ||
    props.bytesPerTexel === null ||
    props.bytesPerTexel <= 0
  )
    return null;
  let width: number = props.width;
  let height: number = props.height;
  let bytes: number = 0;
  for (;;) {
    bytes += width * height * props.bytesPerTexel;
    if (bytes > Number.MAX_SAFE_INTEGER) return null;
    if (!props.mipmapped || (width === 1 && height === 1)) return bytes;
    width = Math.max(1, Math.floor(width / 2));
    height = Math.max(1, Math.floor(height / 2));
  }
}
