/** Fill a box or sample from its file offset and report a short range at EOF. */
export async function readMp4Range(
  file: {
    read(
      buffer: Buffer,
      offset: number,
      length: number,
      position: number,
    ): Promise<{ bytesRead: number }>;
  },
  buffer: Buffer,
  length: number,
  position: number,
): Promise<number> {
  let filled: number = 0;
  while (filled < length) {
    const { bytesRead } = await file.read(
      buffer,
      filled,
      length - filled,
      position + filled,
    );
    if (!bytesRead) break;
    filled += bytesRead;
  }
  return filled;
}
