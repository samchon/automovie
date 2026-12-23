/** The bytes of one box with a 32-bit size. */
export function writeMp4Box(type: string, ...payload: Buffer[]): Buffer {
  const body: Buffer = Buffer.concat(payload);
  const header: Buffer = Buffer.alloc(8);
  header.writeUInt32BE(8 + body.length, 0);
  header.write(type, 4, "latin1");
  return Buffer.concat([header, body]);
}
