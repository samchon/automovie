---
name: 3d-modeling-diffusion
description: Generates a mesh with a text- or image-to-3D model.
---

# Diffusion

Use the model the user chooses, local or hosted. Give it the most specific input available: a shape before an image, and an image before text.

| Read | For |
| --- | --- |
| [Shape hints](shape-hints.md) | An existing shape to preserve |
| [Image hints](image-hints.md) | An image of the subject, or views of it |
| [Text prompts](prompts.md) | Only a description |
| [Request](request.md) | Settings to ask every generation for |
| [3D models](models.md) | Current generators and shape techniques |

Take the result into the project under [Conditioning](../conditioning.md).

A generated 2D image is an appearance reference. It supplies no geometry until an image-to-3D model turns it into a mesh. Repainting rendered frames into video is a separate task.
