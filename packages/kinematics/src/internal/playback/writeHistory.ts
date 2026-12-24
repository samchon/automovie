import type {
  IAutoMovieContactReceipt as Contact,
  IAutoMovieVector3,
} from "@automovie/interface";
import type { IAutoMoviePhysicsHistory } from "@automovie/physics";

/** Use the same layout for the allocation pass and the writing pass. */
export function writeHistory(
  history: IAutoMoviePhysicsHistory,
  target?: Uint8Array,
): number {
  const view = target &&
    new DataView(target.buffer, target.byteOffset, target.byteLength);
  let encoder: TextEncoder | undefined;
  let at = 0;
  function count(value: number): void {
    view?.setUint32(at, value);
    at += 4;
  }
  function number(value: number): void {
    view?.setFloat64(at, value);
    at += 8;
  }
  function text(value: string): void {
    let ascii = true;
    const len = value.length;
    for (let i = 0; i < len; ++i) {
      if (value.charCodeAt(i) >= 0x80) {
        ascii = false;
        break;
      }
    }
    if (ascii) {
      count(len);
      if (target) {
        for (let i = 0; i < len; ++i) target[at + i] = value.charCodeAt(i);
      }
      at += len;
      return;
    }
    encoder ??= new TextEncoder();
    const bytes = encoder.encode(value);
    count(bytes.length);
    target?.set(bytes, at);
    at += bytes.length;
  }
  function vector(value: IAutoMovieVector3): void {
    number(value.x);
    number(value.y);
    number(value.z);
  }
  function side(value: Contact.IA): void {
    text(value.body);
    text(value.bone);
    text(value.shape);
    text(value.material);
  }
  count(history.ownership.length);
  for (const event of history.ownership) {
    text(event.body);
    text(event.bone);
    text(event.kind);
    number(event.time);
  }
  count(history.impulses.length);
  for (const event of history.impulses) {
    text(event.body);
    number(event.time);
  }
  count(history.contacts.length);
  for (const contact of history.contacts) {
    text(contact.id);
    side(contact.a);
    side(contact.b);
    count(contact.samples!.length);
    for (const sample of contact.samples!) {
      number(sample.start);
      number(sample.end);
      vector(sample.point);
      vector(sample.normal);
      number(sample.separation);
      number(sample.compression);
      number(sample.impulse);
      count(sample.appliedImpulse ? 1 : 0);
      if (sample.appliedImpulse) {
        number(sample.appliedImpulse.a);
        number(sample.appliedImpulse.b);
      }
      count(sample.compliant ? 1 : 0);
      if (sample.compliant) {
        vector(sample.compliant.point);
        vector(sample.compliant.normal);
        number(sample.compliant.separation);
        number(sample.compliant.appliedImpulse.a);
        number(sample.compliant.appliedImpulse.b);
      }
    }
  }
  return at;
}
