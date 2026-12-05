/*
 * The models read: Apple's Magic Keyboard with Numeric Keypad and its Touch
 * ID (USB-C) version, and the MacBook Air M4 in its 13 and 15 inch sizes.
 */
/**
 * The read model names each kind selects from in `MODELS`, `never` for a kind
 * without read models.
 */
export interface IKeyboardHardwareKindModels {
  keyboard: "numericKeypad" | "touchId";
  laptop: "air13" | "air15";
}
